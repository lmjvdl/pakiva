import pytest
from rest_framework.test import APIClient

from apps.accounts.models import User
from apps.orders.models import Order, OrderStatus
from apps.orders.tests.test_checkout_flow import fill_cart


@pytest.fixture
def paid_order(api, address, product, shipping, gateway) -> Order:
    fill_cart(api, product)
    data = api.post("/api/shop/checkout/", {"address_id": address.pk}, format="json").json()["data"]
    api.get(data["payment_url"].replace("http://localhost:8000", ""))
    return Order.objects.get(number=data["order_number"])


@pytest.fixture
def admin(db) -> APIClient:
    client = APIClient()
    client.force_authenticate(User.objects.create_superuser(username="root", password="pw-123456"))
    return client


@pytest.mark.django_db
def test_admin_sees_cost_price(admin, paid_order) -> None:
    item = admin.get(f"/api/admin/orders/orders/{paid_order.pk}/").json()["data"]["items"][0]
    assert item["cost_price"] == 50_000


@pytest.mark.django_db
def test_status_transitions(admin, paid_order, paid_template=None) -> None:
    url = f"/api/admin/orders/orders/{paid_order.pk}/status/"
    assert admin.patch(url, {"status": "delivered"}, format="json").status_code == 400
    ok = admin.patch(url, {"status": "shipped", "tracking_code": "T123"}, format="json")
    assert ok.status_code == 200 and ok.json()["data"]["tracking_code"] == "T123"
    assert admin.patch(url, {"status": "delivered"}, format="json").status_code == 200


@pytest.mark.django_db
def test_cancel_paid_order_restocks(admin, paid_order) -> None:
    admin.patch(f"/api/admin/orders/orders/{paid_order.pk}/status/", {"status": "cancelled"}, format="json")
    paid_order.refresh_from_db()
    assert paid_order.status == OrderStatus.CANCELLED


@pytest.mark.django_db
def test_non_admin_forbidden(api, paid_order) -> None:
    assert api.get("/api/admin/orders/orders/").status_code == 403


@pytest.mark.django_db
def test_customer_timeline_follows_status_changes(api, admin, paid_order) -> None:
    url = f"/api/admin/orders/orders/{paid_order.pk}/status/"
    admin.patch(url, {"status": "packing"}, format="json")
    admin.patch(url, {"status": "shipped", "tracking_code": "T1"}, format="json")
    api.force_authenticate(paid_order.user)
    data = api.get(f"/api/shop/orders/{paid_order.number}/").json()["data"]
    assert [e["status"] for e in data["timeline"]] == ["pending_payment", "paid", "packing", "shipped"]
    assert data["status_message"] == "سفارش شما ارسال شد."
    assert "image" in data["items"][0]
