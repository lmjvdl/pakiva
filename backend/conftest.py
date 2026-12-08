import pytest
from django.core.cache import cache
from rest_framework.test import APIClient

from apps.accounts.models import User
from apps.articles.models import Article, ArticleStatus
from apps.catalog.models import Product
from apps.catalog.tests.factories import ProductFactory
from apps.orders.models import Order, OrderItem, OrderStatus
from apps.permissions.models import Permission
from apps.permissions.services.sync import sync_permissions
from apps.rbac.models import Role, UserRole


@pytest.fixture(autouse=True)
def _isolate_cache() -> None:
    """Cached data must never leak between tests."""
    cache.clear()


@pytest.fixture
def community_customer(db) -> User:
    return User.objects.create(username="09140000000", mobile="09140000000", first_name="سارا", last_name="محمدی")


@pytest.fixture
def community_other(db) -> User:
    return User.objects.create(username="09140000001", mobile="09140000001")


def _client(user: User | None = None) -> APIClient:
    client = APIClient()
    if user:
        client.force_authenticate(user)
    return client


@pytest.fixture
def user_api(community_customer) -> APIClient:
    return _client(community_customer)


@pytest.fixture
def other_api(community_other) -> APIClient:
    return _client(community_other)


@pytest.fixture
def guest_api() -> APIClient:
    return APIClient()


@pytest.fixture
def staff_api(db) -> APIClient:
    return _client(User.objects.create_superuser(username="root", password="pw-123456"))


@pytest.fixture
def product(db) -> Product:
    return ProductFactory()


@pytest.fixture
def article(db) -> Article:
    return Article.objects.create(title="راهنمای خرید", slug="buying-guide", source="x", status=ArticleStatus.PUBLISHED)


@pytest.fixture
def make_order():
    def build(user: User, product: Product, status: str = OrderStatus.DELIVERED) -> Order:
        order = Order.objects.create(
            number=f"T{Order.objects.count() + 1}", user=user, status=status, receiver_name="r", receiver_mobile="09120000000",
            province="p", city="c", postal_code="1234567890", address_line="a", items_total=1, total=1,
        )
        OrderItem.objects.create(order=order, product=product, title=product.title, sku=product.sku, brand_name="b", quantity=1, original_price=1, unit_price=1)
        return order

    return build


@pytest.fixture
def role_api(db):
    """Build an API client for a non-superuser holding only the given permission codenames."""

    def build(*codenames: str) -> APIClient:
        sync_permissions()
        user = User.objects.create_user(username=f"staff{User.objects.count()}", password="pw-123456")
        role = Role.objects.create(slug=f"r{Role.objects.count()}", title="نقش")
        role.permissions.set(Permission.objects.filter(codename__in=codenames))
        UserRole.objects.create(user=user, role=role)
        return _client(user)

    return build
