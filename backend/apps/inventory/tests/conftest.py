import pytest
from rest_framework.test import APIClient

from apps.accounts.models import User
from apps.catalog.models import Color, Product, ProductVariant
from apps.catalog.tests.factories import ProductFactory
from apps.inventory.models import MovementKind
from apps.inventory.services.stock import change_stock


def stocked_product(quantity: int = 10, **extra) -> Product:
    """A product whose stock is booked through the ledger, like in production."""
    product = ProductFactory(stock=0, **extra)
    if quantity:
        change_stock(product_id=product.pk, delta=quantity, kind=MovementKind.INITIAL)
    product.refresh_from_db()
    return product


def stocked_variants(**quantities: int) -> tuple[Product, dict[str, ProductVariant]]:
    """A multi-color product; keyword names pick palette colors that exist in the seeded palette."""
    product = ProductFactory(stock=0)
    variants: dict[str, ProductVariant] = {}
    for index, (name, quantity) in enumerate(quantities.items()):
        color, _ = Color.objects.get_or_create(name=name, defaults={"hex_code": "#123456"})
        variant = ProductVariant.objects.create(product=product, color=color, stock=0, sort_order=index)
        if quantity:
            change_stock(product_id=product.pk, variant_id=variant.pk, delta=quantity, kind=MovementKind.INITIAL)
        variants[name] = variant
    product.refresh_from_db()
    return product, variants


@pytest.fixture
def admin(db) -> APIClient:
    client = APIClient()
    client.force_authenticate(User.objects.create_superuser(username="root", password="pw-123456"))
    return client


@pytest.fixture
def customer_client(db) -> APIClient:
    client = APIClient()
    client.force_authenticate(User.objects.create(username="09120000000", mobile="09120000000"))
    return client


@pytest.fixture
def customer(db) -> User:
    return User.objects.create(username="09121110000", mobile="09121110000")
