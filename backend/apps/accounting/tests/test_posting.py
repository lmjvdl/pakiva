from decimal import Decimal

import pytest
from django.utils import timezone

from apps.accounting.models import FiscalYear, JournalEntry, PostingFailure, TaxSettings
from apps.accounting.posting.registry import retry_failure
from apps.accounting.posting.returns import post_return_refunded
from apps.accounting.selectors.balances import trial_balance
from apps.accounting.selectors.statement import party_balance
from apps.accounting.services.fiscal_year import create_fiscal_year
from apps.accounting.services.tax import vat_included_in
from apps.accounts.models import User
from apps.catalog.tests.factories import ProductFactory
from apps.inventory.models import MovementKind, Supplier
from apps.inventory.services.in_store_sale import record_in_store_sale, undo_in_store_sale
from apps.inventory.services.receipt import confirm_receipt, create_receipt
from apps.inventory.services.stock import change_stock
from apps.inventory.tests.conftest import stocked_product
from apps.orders.models import Order, OrderItem, OrderStatus
from apps.orders.services.status import change_status, mark_order_paid
from apps.returns.models import ReturnItem, ReturnRequest, ReturnStatus


def balances() -> dict[str, tuple[int, int]]:
    rows = trial_balance(fiscal_year_id=FiscalYear.objects.get().pk)
    return {row.account.code: (row.debit, row.credit) for row in rows}


def balanced() -> bool:
    values = balances().values()
    return sum(d for d, _ in values) == sum(c for _, c in values)


def pending_order(*, items=160_000, insurance=4_000, discount=0, shipping=30_000, cost=50_000, qty=2) -> Order:
    customer = User.objects.create(username="09150000000", mobile="09150000000")
    product = ProductFactory(stock=0, cost_price=cost)
    order = Order.objects.create(
        number="N1", user=customer, status=OrderStatus.PENDING_PAYMENT, receiver_name="r", receiver_mobile="09120000000", province="p", city="c",
        postal_code="1234567890", address_line="a", items_total=items, insurance_total=insurance, discount_amount=discount, shipping_cost=shipping,
        total=items + insurance - discount + shipping,
    )
    OrderItem.objects.create(order=order, product=product, title=product.title, sku=product.sku, brand_name="b", quantity=qty, original_price=80_000, unit_price=80_000, cost_price=cost)
    return order


def test_vat_included_in_rounds_half_up():
    assert vat_included_in(110, Decimal("10")) == 10
    assert vat_included_in(164_000, Decimal("10")) == 14_909
    assert vat_included_in(0, Decimal("10")) == 0


def test_paid_order_books_sale_shipping_and_cost(year):
    order = pending_order()
    mark_order_paid(order.pk)
    rows = balances()
    assert rows["1104"] == (194_000, 0)
    assert rows["4101"] == (0, 164_000) and rows["4105"] == (0, 30_000)
    assert rows["5101"] == (100_000, 0) and rows["1109"] == (0, 100_000)
    assert balanced()


def test_order_discount_goes_to_contra_revenue(year):
    mark_order_paid(pending_order(discount=10_000).pk)
    assert balances()["4102"] == (10_000, 0)
    assert balanced()


def test_vat_when_enabled_is_extracted_from_goods(year):
    TaxSettings.objects.update_or_create(pk=1, defaults={"vat_enabled": True, "vat_percent": Decimal("10")})
    mark_order_paid(pending_order().pk)
    rows = balances()
    assert rows["2103"] == (0, 14_909) and rows["4101"] == (0, 149_091)
    assert balanced()


def test_posting_is_idempotent(year):
    order = pending_order()
    mark_order_paid(order.pk)
    from apps.accounting.posting.sales import post_order_paid

    post_order_paid(order.pk)
    assert JournalEntry.objects.filter(source_type="order").count() == 1


def test_cancelling_a_paid_order_reverses_the_sale(year):
    order = pending_order()
    mark_order_paid(order.pk)
    change_status(order, OrderStatus.CANCELLED)
    assert all(debit == credit for debit, credit in balances().values())


def test_missing_fiscal_year_never_blocks_the_order(db):
    order = pending_order()
    paid = mark_order_paid(order.pk)
    assert paid.status == OrderStatus.PROCESSING
    failure = PostingFailure.objects.get()
    assert (failure.source_type, failure.action, failure.resolved_at) == ("order", "paid", None)
    assert failure.error


def test_retry_after_creating_the_year_resolves(db):
    order = pending_order()
    mark_order_paid(order.pk)
    failure = PostingFailure.objects.get()
    from apps.utils.date_converter.converter import to_jalali_date

    create_fiscal_year(to_jalali_date(timezone.localdate()).year)
    assert retry_failure(failure) is True
    assert JournalEntry.objects.filter(source_type="order", action="paid").count() == 1
    assert PostingFailure.objects.filter(resolved_at__isnull=True).count() == 0


def test_in_store_sale_and_undo(money):
    product = stocked_product(5, price=100_000, cost_price=60_000)
    sale = record_in_store_sale(product_id=product.pk, variant_id=None, quantity=2, unit_price=90_000)
    rows = balances()
    assert rows[money.account.code] == (180_000, 0) and rows["5101"] == (120_000, 0)
    undo_in_store_sale(sale, None)
    assert all(debit == credit for debit, credit in balances().values())


def test_in_store_sale_without_cash_box_is_recorded_as_failure(year):
    product = stocked_product(5, price=100_000, cost_price=60_000)
    record_in_store_sale(product_id=product.pk, variant_id=None, quantity=1, unit_price=90_000)
    assert PostingFailure.objects.get().error


def test_receipt_confirmation_books_payable_to_supplier(year):
    supplier = Supplier.objects.create(name="تأمین‌کننده")
    product = ProductFactory(stock=0)
    receipt = create_receipt({"supplier": supplier}, [{"product": product, "quantity": 4, "unit_cost": 25_000}], None)
    confirm_receipt(receipt, None)
    rows = balances()
    assert rows["1109"] == (100_000, 0) and rows["2101"] == (0, 100_000)
    from apps.accounting.models import Party

    assert party_balance(Party.objects.get(supplier=supplier)) == -100_000


def test_damage_and_stocktake_gain_hit_inventory(year):
    product = stocked_product(10, cost_price=10_000)
    change_stock(product_id=product.pk, delta=-2, kind=MovementKind.DAMAGE, unit_cost=10_000)
    change_stock(product_id=product.pk, delta=1, kind=MovementKind.STOCKTAKE, unit_cost=10_000)
    rows = balances()
    assert rows["6104"] == (20_000, 0)
    assert rows["6105"] == (0, 10_000)
    assert balanced()


def test_return_refund_posts_revenue_reversal_and_restock(year):
    customer = User.objects.create(username="09151111111", mobile="09151111111")
    order = pending_order()
    request = ReturnRequest.objects.create(
        number="R1", order=order, user=customer, status=ReturnStatus.REFUNDED, refund_amount=82_000, refunded_at=timezone.now(),
    )
    item = order.items.get()
    ReturnItem.objects.create(
        request=request, order_item=item, title="t", sku="s", quantity=1, unit_price=80_000, reason_title="r", reason_fault="store", accepted_quantity=1, restocked_quantity=1,
    )
    post_return_refunded(request.pk)
    rows = balances()
    assert rows["4102"] == (82_000, 0) and rows["2106"] == (0, 82_000)
    assert rows["1109"] == (50_000, 0) and rows["5101"] == (0, 50_000)
    assert balanced()


def test_tax_and_failure_endpoints(admin, year):
    base = "/api/admin/accounting"
    assert admin.get(f"{base}/tax-settings/").json()["data"]["vat_enabled"] is False
    saved = admin.put(f"{base}/tax-settings/", {"vat_enabled": True, "vat_percent": "9.00"}, format="json")
    assert saved.status_code == 200 and TaxSettings.load().vat_percent == Decimal("9.00")
    PostingFailure.objects.create(source_type="order", source_id="999", action="paid", error="x")
    listed = admin.get(f"{base}/posting-failures/").json()["data"]["results"]
    assert len(listed) == 1
    assert admin.post(f"{base}/posting-failures/{listed[0]['id']}/retry/").status_code == 400


def test_voiding_a_sale_whose_posting_failed_closes_the_failure(year):
    product = stocked_product(5, price=100_000, cost_price=60_000)
    sale = record_in_store_sale(product_id=product.pk, variant_id=None, quantity=1, unit_price=90_000)
    failure = PostingFailure.objects.get()
    undo_in_store_sale(sale, None)
    failure.refresh_from_db()
    assert failure.resolved_at is not None
    assert JournalEntry.objects.filter(source_type="in_store_sale").count() == 0


def test_cancelling_an_order_whose_posting_failed_closes_the_failure(db):
    order = pending_order()
    mark_order_paid(order.pk)
    change_status(order, OrderStatus.CANCELLED)
    assert PostingFailure.objects.filter(resolved_at__isnull=True).count() == 0
