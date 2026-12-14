from datetime import date

import pytest

from apps.accounting.models import Account, FiscalYear, PostingFailure
from apps.accounting.selectors.balances import trial_balance
from apps.accounting.services.fiscal_year import create_fiscal_year
from apps.catalog.tests.factories import ProductFactory
from apps.common.exceptions import DomainError
from apps.inventory.models import StockUnit, UnitStatus
from apps.inventory.services import units as svc
from apps.inventory.services.in_store_sale import record_in_store_sale, undo_in_store_sale
from apps.inventory.services.receipt import confirm_receipt, create_receipt

IMEI_A = "490154203237518"  # valid Luhn
IMEI_B = "356938035643809"  # valid Luhn
BAD_IMEI = "490154203237519"


def phone(**extra):
    return ProductFactory(stock=0, tracks_serials=True, warranty_months=18, price=20_000_000, cost_price=15_000_000, **extra)


def receive(product, serials, cost=15_000_000):
    receipt = create_receipt({}, [{"product": product, "quantity": len(serials), "unit_cost": cost, "serials": serials}], None)
    return confirm_receipt(receipt, None)


def test_imei_validation_and_normalisation():
    assert svc.clean_serials([" 4901 54203237518 "]) == [IMEI_A]
    with pytest.raises(DomainError):
        svc.clean_serials([BAD_IMEI])
    with pytest.raises(DomainError):
        svc.clean_serials([IMEI_A, IMEI_A.lower()])
    assert svc.clean_serials(["ab-123"]) == ["AB-123"]  # non-IMEI serials are not Luhn-checked


def test_add_months_clamps_to_month_end():
    assert svc.add_months(date(2026, 1, 31), 1) == date(2026, 2, 28)
    assert svc.add_months(date(2026, 11, 15), 18) == date(2028, 5, 15)
    assert svc.add_months(date(2024, 1, 31), 1) == date(2024, 2, 29)


def test_receipt_requires_a_serial_per_unit(db):
    product = phone()
    receipt = create_receipt({}, [{"product": product, "quantity": 2, "unit_cost": 1, "serials": [IMEI_A]}], None)
    with pytest.raises(DomainError):
        confirm_receipt(receipt, None)
    assert StockUnit.objects.count() == 0 and product.stock == 0


def test_receipt_creates_units_with_their_cost(db):
    product = phone()
    receive(product, [IMEI_A, IMEI_B])
    product.refresh_from_db()
    assert product.stock == 2
    assert set(StockUnit.objects.values_list("serial", "cost", "status")) == {(IMEI_A, 15_000_000, "in_stock"), (IMEI_B, 15_000_000, "in_stock")}


def test_duplicate_serial_across_receipts_rejected(db):
    product = phone()
    receive(product, [IMEI_A])
    receipt = create_receipt({}, [{"product": product, "quantity": 1, "unit_cost": 1, "serials": [IMEI_A]}], None)
    with pytest.raises(DomainError):
        confirm_receipt(receipt, None)


def test_in_store_sale_needs_serial_one_at_a_time_and_sets_warranty(db):
    product = phone()
    receive(product, [IMEI_A, IMEI_B])
    with pytest.raises(DomainError):
        record_in_store_sale(product_id=product.pk, variant_id=None, quantity=1)
    with pytest.raises(DomainError):
        record_in_store_sale(product_id=product.pk, variant_id=None, quantity=2, serial=IMEI_A)
    sale = record_in_store_sale(product_id=product.pk, variant_id=None, quantity=1, serial=IMEI_A, unit_price=19_000_000)
    unit = StockUnit.objects.get(serial=IMEI_A)
    assert unit.status == UnitStatus.SOLD and unit.sale == sale and unit.sold_price == 19_000_000
    assert unit.warranty_ends_on is not None and svc.warranty_state(unit)["active"] is True
    assert sale.cost_price == 15_000_000  # the unit's own cost, not an average


def test_sale_cost_is_specific_to_the_unit(db):
    product = phone()
    receive(product, [IMEI_A], cost=14_000_000)
    receive(product, [IMEI_B], cost=16_000_000)
    sale = record_in_store_sale(product_id=product.pk, variant_id=None, quantity=1, serial=IMEI_B)
    assert sale.cost_price == 16_000_000


def test_cannot_sell_sold_or_foreign_serial(db):
    product, other = phone(), phone()
    receive(product, [IMEI_A])
    receive(other, [IMEI_B])
    record_in_store_sale(product_id=product.pk, variant_id=None, quantity=1, serial=IMEI_A)
    with pytest.raises(DomainError):
        record_in_store_sale(product_id=product.pk, variant_id=None, quantity=1, serial=IMEI_A)
    with pytest.raises(DomainError):
        record_in_store_sale(product_id=product.pk, variant_id=None, quantity=1, serial=IMEI_B)


def test_undo_sale_puts_unit_back(db):
    product = phone()
    receive(product, [IMEI_A])
    sale = record_in_store_sale(product_id=product.pk, variant_id=None, quantity=1, serial=IMEI_A)
    undo_in_store_sale(sale, None)
    unit = StockUnit.objects.get(serial=IMEI_A)
    assert unit.status == UnitStatus.IN_STOCK and unit.sale is None and unit.warranty_ends_on is None


def test_defective_repair_and_write_off_keep_stock_in_step(db):
    product = phone()
    receive(product, [IMEI_A, IMEI_B])
    first = StockUnit.objects.get(serial=IMEI_A)
    svc.set_defective(first, None, "صفحه شکسته")
    product.refresh_from_db()
    assert product.stock == 1
    svc.repair(first, None)
    product.refresh_from_db()
    assert product.stock == 2
    svc.write_off(first, None, "مفقود")
    product.refresh_from_db()
    assert product.stock == 1 and StockUnit.objects.get(serial=IMEI_A).status == UnitStatus.WRITTEN_OFF
    with pytest.raises(DomainError):
        svc.repair(first, None)


def test_trade_in_adds_unit_and_books_purchase(db):
    create_fiscal_year(1405)
    from apps.treasury.models import CashBox
    from apps.treasury.services.money_accounts import create_money_account

    box = create_money_account(CashBox, {"name": "صندوق"})
    product = phone()
    unit = svc.trade_in(product=product, variant_id=None, serial=IMEI_A, cost=6_000_000, seller_name="علی", payment_account=box.account, entry_date=date(2026, 5, 1), actor=None)
    product.refresh_from_db()
    assert product.stock == 1 and unit.cost == 6_000_000 and unit.status == UnitStatus.IN_STOCK
    rows = {r.account.code: (r.debit, r.credit) for r in trial_balance(fiscal_year_id=FiscalYear.objects.get().pk)}
    assert rows["1109"] == (6_000_000, 0) and rows[box.account.code] == (0, 6_000_000)


def test_trade_in_of_a_sold_unit_reuses_the_record(db):
    create_fiscal_year(1405)
    from apps.treasury.models import CashBox
    from apps.treasury.services.money_accounts import create_money_account

    box = create_money_account(CashBox, {"name": "صندوق"})
    product = phone()
    receive(product, [IMEI_A])
    record_in_store_sale(product_id=product.pk, variant_id=None, quantity=1, serial=IMEI_A)
    unit = svc.trade_in(product=product, variant_id=None, serial=IMEI_A, cost=5_000_000, seller_name="مشتری", payment_account=box.account, entry_date=date(2026, 5, 1), actor=None)
    assert StockUnit.objects.count() == 1 and unit.cost == 5_000_000 and unit.status == UnitStatus.IN_STOCK
    assert [e.kind for e in unit.events.all()][-2:] == ["traded_in_again", "traded_in"]


def test_trade_in_rejects_in_stock_serial_and_untracked_product(db):
    box = Account.objects.get(code="1101")
    product = phone()
    receive(product, [IMEI_A])
    with pytest.raises(DomainError):
        svc.trade_in(product=product, variant_id=None, serial=IMEI_A, cost=1, seller_name="x", payment_account=box, entry_date=date(2026, 5, 1), actor=None)
    with pytest.raises(DomainError):
        svc.trade_in(product=ProductFactory(), variant_id=None, serial=IMEI_B, cost=1, seller_name="x", payment_account=box, entry_date=date(2026, 5, 1), actor=None)


def test_api_lookup_and_trade_in(admin, db):
    create_fiscal_year(1405)
    product = phone()
    receive(product, [IMEI_A])
    sale = record_in_store_sale(product_id=product.pk, variant_id=None, quantity=1, serial=IMEI_A)
    found = admin.get(f"/api/admin/inventory/units/lookup/?serial={IMEI_A}").json()["data"]
    assert found["status"] == "sold" and found["warranty"]["active"] is True and found["buyer_name"] == ""
    assert admin.get("/api/admin/inventory/units/lookup/?serial=NOPE").status_code == 404
    assert sale.pk


def test_order_assignment_adjusts_cost_and_cancel_releases(db):
    from apps.accounts.models import User
    from apps.orders.models import Order, OrderItem, OrderStatus
    from apps.orders.services.status import change_status, mark_order_paid

    create_fiscal_year(1405)
    product = phone()
    receive(product, [IMEI_A], cost=16_000_000)
    customer = User.objects.create(username="09150000000", mobile="09150000000")
    order = Order.objects.create(
        number="N7", user=customer, status=OrderStatus.PENDING_PAYMENT, receiver_name="علی", receiver_mobile="09120000000", province="p", city="c",
        postal_code="1234567890", address_line="a", items_total=20_000_000, total=20_000_000,
    )
    item = OrderItem.objects.create(order=order, product=product, title=product.title, sku=product.sku, brand_name="b", quantity=1, original_price=20_000_000, unit_price=20_000_000, cost_price=15_000_000)
    mark_order_paid(order.pk)
    svc.assign_order_item(item.pk, [IMEI_A], None)
    unit = StockUnit.objects.get(serial=IMEI_A)
    assert unit.status == UnitStatus.SOLD and unit.buyer_mobile == "09120000000"
    rows = {r.account.code: (r.debit, r.credit) for r in trial_balance(fiscal_year_id=FiscalYear.objects.get().pk)}
    assert rows["5101"] == (16_000_000, 0)  # 15M at payment + 1M true-up
    with pytest.raises(DomainError):
        svc.assign_order_item(item.pk, [IMEI_B], None)
    change_status(order, OrderStatus.CANCELLED)
    assert StockUnit.objects.get(serial=IMEI_A).status == UnitStatus.IN_STOCK
    assert not PostingFailure.objects.exists()
