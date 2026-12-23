import jdatetime
import pytest
from django.utils import timezone
from rest_framework.test import APIClient

from apps.accounting.models import JournalEntry
from apps.accounting.services.fiscal_year import create_fiscal_year
from apps.accounts.models import User
from apps.inventory.models import MovementKind, StockMovement
from apps.orders import messages
from apps.orders.models import CancellationRefundStatus, Order, OrderCancellation, OrderStatus
from apps.orders.services.status import change_status
from apps.orders.tests.test_checkout_flow import fill_cart
from apps.payments.models import Payment
from apps.reports.selectors.others import live_counters, payments_report
from apps.reports.selectors.sales import totals
from apps.reports.services.periods import DateRange
from apps.sms.models import SmsLog

ACCOUNT = {"refund_iban": "IR062960000000100324200001", "refund_holder": "علی رضایی", "owner_confirmed": True}


@pytest.fixture
def fiscal_year(db):
    return create_fiscal_year(jdatetime.date.fromgregorian(date=timezone.localdate()).year)


@pytest.fixture
def pending_order(api, address, product, shipping, gateway) -> Order:
    fill_cart(api, product)
    data = api.post("/api/shop/checkout/", {"address_id": address.pk}, format="json").json()["data"]
    return Order.objects.get(number=data["order_number"])


@pytest.fixture
def paid_order(api, pending_order) -> Order:
    api.get(f"/api/payments/callback/{Payment.objects.get(order=pending_order).pk}/?Status=OK")
    pending_order.refresh_from_db()
    return pending_order


@pytest.fixture
def admin(db) -> APIClient:
    client = APIClient()
    client.force_authenticate(User.objects.create_superuser(username="root", password="pw-123456"))
    return client


def cancel(api: APIClient, order: Order, **changes):
    return api.post(f"/api/shop/orders/{order.number}/cancel/", {**ACCOUNT, **changes}, format="json")


def today() -> DateRange:
    return DateRange(timezone.localdate(), timezone.localdate())


@pytest.mark.django_db
@pytest.mark.parametrize("status", [OrderStatus.PAID, OrderStatus.PROCESSING, OrderStatus.PACKING])
def test_customer_cancels_a_paid_order_before_shipping(api, paid_order, product, status) -> None:
    Order.objects.filter(pk=paid_order.pk).update(status=status)
    response = cancel(api, paid_order, reason="منصرف شدم")
    data = response.json()["data"]
    assert response.status_code == 200 and response.json()["message"] == messages.CANCELLED_REFUND_PENDING
    assert data["status"] == "cancelled" and data["can_cancel"] is False
    assert data["cancellation"]["refund_amount"] == paid_order.total and data["cancellation"]["refund_iban"] == ACCOUNT["refund_iban"]
    assert data["cancellation"]["by_customer"] is True and data["cancellation"]["reason"] == "منصرف شدم"
    product.refresh_from_db()
    assert product.stock == 10 and product.sold_count == 0
    assert StockMovement.objects.filter(kind=MovementKind.ORDER_RELEASE, reference=paid_order.number).count() == 1


@pytest.mark.django_db
@pytest.mark.parametrize("status", [OrderStatus.SHIPPED, OrderStatus.DELIVERED, OrderStatus.CANCELLED])
def test_shipped_or_finished_orders_cannot_be_cancelled(api, paid_order, status) -> None:
    Order.objects.filter(pk=paid_order.pk).update(status=status)
    response = cancel(api, paid_order)
    assert response.status_code == 400 and response.json()["message"] == messages.CANCEL_NOT_ALLOWED
    assert not OrderCancellation.objects.exists()


@pytest.mark.django_db
@pytest.mark.parametrize(("change", "field"), [
    ({"refund_iban": "IR062960000000100324200002"}, "refund_iban"), ({"refund_iban": ""}, "refund_iban"),
    ({"refund_holder": ""}, "refund_holder"), ({"owner_confirmed": False}, "owner_confirmed"),
])
def test_paid_cancellation_needs_a_valid_account_of_the_buyer(api, paid_order, change, field) -> None:
    response = cancel(api, paid_order, **change)
    assert response.status_code == 400 and field in response.json()["errors"]
    paid_order.refresh_from_db()
    assert paid_order.status == OrderStatus.PROCESSING


@pytest.mark.django_db
def test_unpaid_order_is_cancelled_without_an_account(api, pending_order, product) -> None:
    response = api.post(f"/api/shop/orders/{pending_order.number}/cancel/", {}, format="json")
    assert response.status_code == 200 and response.json()["data"]["cancellation"] is None
    product.refresh_from_db()
    assert product.stock == 10


@pytest.mark.django_db
def test_nobody_cancels_someone_elses_order(paid_order) -> None:
    stranger = APIClient()
    stranger.force_authenticate(User.objects.create(username="09130000000", mobile="09130000000"))
    assert cancel(stranger, paid_order).status_code == 404


@pytest.mark.django_db
def test_cancelled_order_leaves_every_report(api, fiscal_year, paid_order) -> None:
    before = totals(today())
    assert before["orders"] == 1 and before["revenue"] == 160_000
    cancel(api, paid_order)
    after = totals(today())
    assert after["orders"] == after["revenue"] == after["profit"] == after["units"] == 0
    assert not [row for row in payments_report(today()) if row["status"] == "paid"]
    entries = JournalEntry.objects.filter(source_type="order", source_id=str(paid_order.pk))
    assert entries.count() == 1 and hasattr(entries.get(), "reversed_by")


@pytest.mark.django_db
def test_admin_registers_the_refund_once(api, admin, paid_order) -> None:
    from apps.sms.models import SmsTemplate

    SmsTemplate.objects.update_or_create(key="order_refunded", defaults={"title": "t", "body": "{order_number} {amount}"})
    cancel(api, paid_order)
    assert live_counters()["cancellations_to_refund"] == 1
    url = f"/api/admin/orders/orders/{paid_order.pk}/refund/"
    assert admin.post(url, {}, format="json").json()["message"] == messages.REFUND_REFERENCE_REQUIRED
    done = admin.post(url, {"reference": "REF-1"}, format="json")
    assert done.status_code == 200 and done.json()["data"]["cancellation"]["refund_status"] == CancellationRefundStatus.REFUNDED
    assert admin.post(url, {"reference": "REF-2"}, format="json").status_code == 400
    assert live_counters()["cancellations_to_refund"] == 0
    assert SmsLog.objects.filter(text=f"{paid_order.number} {paid_order.total}").exists()


@pytest.mark.django_db
def test_customer_adds_the_account_after_staff_cancelled(api, admin, paid_order) -> None:
    change_status(paid_order, OrderStatus.CANCELLED)
    url = f"/api/shop/orders/{paid_order.number}/refund-account/"
    assert api.patch(url, {**ACCOUNT, "owner_confirmed": False}, format="json").status_code == 400
    saved = api.patch(url, ACCOUNT, format="json")
    assert saved.status_code == 200 and saved.json()["data"]["cancellation"]["refund_holder"] == ACCOUNT["refund_holder"]
    admin.post(f"/api/admin/orders/orders/{paid_order.pk}/refund/", {"reference": "R"}, format="json")
    assert api.patch(url, ACCOUNT, format="json").status_code == 400


@pytest.mark.django_db
def test_admin_filters_orders_waiting_for_a_refund(api, admin, paid_order) -> None:
    query = {"cancellation__refund_status": "pending"}
    assert admin.get("/api/admin/orders/orders/", query).json()["data"]["count"] == 0
    cancel(api, paid_order)
    assert admin.get("/api/admin/orders/orders/", query).json()["data"]["count"] == 1
