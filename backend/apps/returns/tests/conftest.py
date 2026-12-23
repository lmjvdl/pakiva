from datetime import timedelta

import json

import pytest
from django.core.cache import cache
from django.core.files.uploadedfile import SimpleUploadedFile
from django.utils import timezone
from rest_framework.test import APIClient

from apps.accounts.models import User
from apps.catalog.tests.factories import ProductFactory
from apps.inventory.models import MovementKind
from apps.inventory.services.stock import change_stock
from apps.orders.models import Order, OrderItem, OrderStatus, OrderStatusEvent
from apps.returns.models import ReturnReason, ReturnRequest
from apps.sms.models import SmsTemplate

REFUND_ACCOUNT = {"refund_iban": "IR062960000000100324200001", "refund_holder": "علی رضایی", "owner_confirmed": True}
PNG = b"\x89PNG\r\n\x1a\n" + b"0" * 32


def photo(name: str = "damage.png") -> SimpleUploadedFile:
    return SimpleUploadedFile(name, PNG, content_type="image/png")


@pytest.fixture(autouse=True)
def _clear_cache() -> None:
    cache.clear()


@pytest.fixture
def user(db) -> User:
    return User.objects.create(username="09121111111", mobile="09121111111")


@pytest.fixture
def api(user) -> APIClient:
    client = APIClient()
    client.force_authenticate(user)
    return client


@pytest.fixture
def admin(db) -> APIClient:
    client = APIClient()
    client.force_authenticate(User.objects.create_superuser(username="root", password="pw-123456"))
    return client


@pytest.fixture(autouse=True)
def _no_seeded_reasons(db) -> None:
    """The data migration seeds default reasons; tests define their own."""
    ReturnReason.objects.all().delete()


@pytest.fixture
def store_reason(db) -> ReturnReason:
    return ReturnReason.objects.create(title="کالا شکسته رسیده", fault="store", requires_photo=True)


@pytest.fixture
def customer_reason(db) -> ReturnReason:
    return ReturnReason.objects.create(title="منصرف شدم", fault="customer")


@pytest.fixture
def sms_templates(db) -> None:
    for key in ("return_requested", "return_approved", "return_rejected", "return_received", "return_refunded"):
        SmsTemplate.objects.update_or_create(key=key, defaults={"title": key, "body": "{return_number}"})


def make_order(user: User, *, delivered_days_ago: int | None = 1, quantity: int = 3, returnable: bool = True, shipping_cost: int = 30_000) -> Order:
    """A delivered order with one line (price 80_000, insurance 2_000) of a stocked product."""
    product = ProductFactory(stock=0, price=100_000, cost_price=50_000)
    change_stock(product_id=product.pk, delta=10, kind=MovementKind.INITIAL)
    total = quantity * 82_000 + shipping_cost
    order = Order.objects.create(
        number=f"PK{Order.objects.count() + 1:09d}", user=user, status=OrderStatus.DELIVERED if delivered_days_ago is not None else OrderStatus.SHIPPED,
        receiver_name="علی", receiver_mobile="09120000000", province="تهران", city="تهران", postal_code="1234567890", address_line="خیابان ولیعصر",
        items_total=quantity * 80_000, insurance_total=quantity * 2_000, shipping_cost=shipping_cost, total=total, paid_at=timezone.now(),
    )
    OrderItem.objects.create(
        order=order, product=product, title=product.title, sku=product.sku, brand_name="b", quantity=quantity, original_price=100_000,
        discount_percent=20, unit_price=80_000, cost_price=50_000, insurance_cost=2_000, is_returnable=returnable,
    )
    if delivered_days_ago is not None:
        event = OrderStatusEvent.objects.create(order=order, status=OrderStatus.DELIVERED)
        OrderStatusEvent.objects.filter(pk=event.pk).update(created_at=timezone.now() - timedelta(days=delivered_days_ago))
    return order


@pytest.fixture
def order(user) -> Order:
    return make_order(user)


def open_request(api: APIClient, order, reason, quantity: int = 3, **extra) -> ReturnRequest:
    item = order.items.get()
    items = json.dumps([{"order_item": item.pk, "quantity": quantity, "reason": reason.pk}])
    response = api.post("/api/returns/requests/", {"order_number": order.number, "items": items, **REFUND_ACCOUNT, "photos": extra.pop("photos", [])}, format="multipart")
    assert response.status_code == 201, response.json()
    return ReturnRequest.objects.get(number=response.json()["data"]["number"])


def act(admin: APIClient, request: ReturnRequest, action: str, payload: dict | None = None, method: str = "post"):
    return getattr(admin, method)(f"/api/admin/returns/requests/{request.pk}/{action}/", payload or {}, format="json")


def inspect(admin: APIClient, request: ReturnRequest, accepted: int, restock: int):
    item = request.items.get()
    return act(admin, request, "receive", {"items": [{"id": item.pk, "accepted_quantity": accepted, "restock_quantity": restock}]})


@pytest.fixture
def approved(api, admin, order, customer_reason, sms_templates) -> ReturnRequest:
    request = open_request(api, order, customer_reason)
    assert act(admin, request, "approve", {"response": "بفرستید"}).status_code == 200
    request.refresh_from_db()
    return request
