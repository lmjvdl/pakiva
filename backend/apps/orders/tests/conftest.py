import pytest
from django.core.cache import cache
from rest_framework.test import APIClient

from apps.accounts.models import Address, User
from apps.catalog.tests.factories import ProductFactory
from apps.geo.tests.helpers import tehran_city
from apps.payments.models import GatewayKind, PaymentGateway
from apps.shipping.models import ShippingProvider, ShippingProviderKind
from apps.sms.models import SmsTemplate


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
def address(user) -> Address:
    tehran = tehran_city()
    return Address.objects.create(
        user=user, title="خانه", receiver_name="علی", receiver_mobile="09120000000", province=tehran.province,
        city=tehran, postal_code="1234567890", address_line="خیابان ولیعصر", is_default=True,
    )


@pytest.fixture
def product(db):
    return ProductFactory(price=100_000, discount_percent=20, cost_price=50_000, insurance_cost=2_000, stock=10, weight_grams=500)


@pytest.fixture
def shipping(db) -> ShippingProvider:
    return ShippingProvider.objects.create(kind=ShippingProviderKind.FIXED, title="پست", is_default=True, base_cost=30_000, per_kg_cost=10_000)


@pytest.fixture
def gateway(db) -> PaymentGateway:
    return PaymentGateway.objects.create(kind=GatewayKind.FAKE, title="آزمایشی", is_default=True)


@pytest.fixture
def paid_template(db) -> SmsTemplate:
    return SmsTemplate.objects.update_or_create(key="order_paid", defaults={"title": "پرداخت", "body": "سفارش {order_number} ثبت شد"})[0]
