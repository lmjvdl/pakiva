from datetime import datetime, timedelta

import pytest
from django.utils import timezone
from rest_framework.test import APIClient

from apps.accounts.models import User
from apps.orders.models import Order, OrderItem, OrderStatus


@pytest.fixture
def admin(db) -> APIClient:
    client = APIClient()
    client.force_authenticate(User.objects.create_superuser(username="root", password="pw-123456"))
    return client


def make_order(user: User, *, paid_at, status=OrderStatus.PAID, qty=3, unit=80_000, original=100_000, cost=50_000, number=None, province="تهران", sku="S1", title="یخچال", brand="آریا", owner="فروشگاه") -> Order:
    order = Order.objects.create(
        number=number or f"PK{Order.objects.count() + 1:09d}", user=user, status=status, receiver_name="ع", receiver_mobile="09120000000",
        province=province, city="c", postal_code="1234567890", address_line="a", items_total=unit * qty, insurance_total=5_000,
        shipping_cost=40_000, total=unit * qty + 45_000, paid_at=paid_at if status != OrderStatus.PENDING_PAYMENT else None,
    )
    OrderItem.objects.create(
        order=order, title=title, sku=sku, brand_name=brand, owner_name=owner, quantity=qty, original_price=original,
        discount_percent=20 if original != unit else 0, unit_price=unit, cost_price=cost, insurance_cost=1_000,
    )
    return order


@pytest.fixture
def customer(db) -> User:
    return User.objects.create(username="09121110000", mobile="09121110000")


def at(days_ago: int = 0) -> datetime:
    return timezone.now() - timedelta(days=days_ago)
