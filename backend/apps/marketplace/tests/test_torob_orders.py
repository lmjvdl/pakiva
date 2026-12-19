from datetime import timedelta

import pytest
from django.conf import settings
from django.utils import timezone

from apps.accounts.models import User
from apps.catalog.tests.factories import ProductFactory
from apps.marketplace.tests.test_torob import HOST, post, signer  # noqa: F401
from apps.orders.models import Order, OrderItem, OrderStatus
from apps.orders.services.torob_clid import clean_torob_clid
from apps.payments.models import GatewayKind, Payment, PaymentGateway, PaymentStatus
from rest_framework.test import APIClient

URL = "/api/marketplace/torob/v1/orders"
SINCE = "2020-01-01T00:00:00Z"


def get(token, **params):
    headers = {"HTTP_X_TOROB_TOKEN": token, "HTTP_X_TOROB_TOKEN_VERSION": "1"} if token else {}
    return APIClient().get(URL, {"purchase_timestamp_gt": SINCE, "limit": 10, **params}, **headers)


@pytest.fixture
def order(db):
    user = User.objects.create(username="09121111111", mobile="09121111111")
    product = ProductFactory(slug="kettle")
    paid_at = timezone.now()
    order = Order.objects.create(
        number="HP1", user=user, receiver_name="a", receiver_mobile="09120000000", province="p", city="c", postal_code="1", address_line="x",
        items_total=300_000, discount_amount=50_000, shipping_cost=40_000, total=290_000, status=OrderStatus.PAID, paid_at=paid_at, torob_clid="abc-123",
    )
    OrderItem.objects.create(order=order, product=product, title="t", sku="s", brand_name="b", quantity=2, original_price=150_000, unit_price=150_000)
    gateway = PaymentGateway.objects.create(kind=GatewayKind.FAKE, title="g")
    Payment.objects.create(order=order, gateway=gateway, amount=290_000, status=PaymentStatus.PAID)
    return order


def test_clid_validation() -> None:
    assert clean_torob_clid(" a1b2-c3_d4 ") == "a1b2-c3_d4"
    assert clean_torob_clid("") == "" and clean_torob_clid("x" * 65) == "" and clean_torob_clid("a b") == "" and clean_torob_clid("<script>") == ""


def test_auth_required(mp, signer, order) -> None:
    assert get(None).status_code == 401
    assert get(signer(aud="other.ir")).status_code == 401


def test_disabled_by_default_returns_403(mp, signer, order) -> None:
    assert get(signer()).status_code == 403


def test_parameters_are_validated(mp, signer, order) -> None:
    mp.order_tracking_enabled = True
    mp.save()
    token = signer()
    assert get(token, limit=0).status_code == 400
    assert get(token, limit=1001).status_code == 400
    assert get(token, limit="x").status_code == 400
    assert get(token, purchase_timestamp_gt="yesterday").status_code == 400
    assert get(token, purchase_timestamp_gt="2020-01-01T00:00:00").status_code == 400


def test_returns_torob_orders_in_documented_shape(mp, signer, order) -> None:
    mp.order_tracking_enabled = True
    mp.save()
    response = get(signer())
    assert response.status_code == 200
    (item,) = response.json()["data"]
    assert item["torob_clid"] == "abc-123" and item["status"] == "completed"
    assert item["order_value"] == 250_000 and item["shipping_amount"] == 40_000 and item["phone_number"] == "09121111111"
    assert item["psp"] == "fake" and item["purchase_timestamp"].endswith("Z") and item["last_updated_timestamp"].endswith("Z")
    assert item["products"] == [{"product_url": f"{settings.FRONTEND_URL.rstrip('/')}/product/kettle", "product_price": 150_000, "quantity": 2}]


def test_only_torob_paid_orders_cancellation_and_cursor(mp, signer, order) -> None:
    mp.order_tracking_enabled = True
    mp.save()
    Order.objects.filter(pk=order.pk).update(status=OrderStatus.CANCELLED)
    other = Order.objects.create(
        number="HP2", user=order.user, receiver_name="a", receiver_mobile="09120000000", province="p", city="c", postal_code="1", address_line="x",
        items_total=1, total=1, status=OrderStatus.PAID, paid_at=timezone.now(),
    )
    Order.objects.create(
        number="HP3", user=order.user, receiver_name="a", receiver_mobile="09120000000", province="p", city="c", postal_code="1", address_line="x",
        items_total=1, total=1, torob_clid="unpaid-1",
    )
    data = get(signer()).json()["data"]
    assert [row["torob_clid"] for row in data] == ["abc-123"] and data[0]["status"] == "cancelled" and other.torob_clid == ""
    later = (order.paid_at + timedelta(seconds=1)).strftime("%Y-%m-%dT%H:%M:%S.%fZ")
    assert get(signer(), purchase_timestamp_gt=later).json()["data"] == []
