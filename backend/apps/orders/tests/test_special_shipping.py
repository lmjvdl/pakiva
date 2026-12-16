import pytest

from apps.catalog.models import ShippingMode
from apps.catalog.tests.factories import ProductFactory
from apps.shipping.models import ShippingProvider, ShippingProviderKind


@pytest.fixture
def freight(db) -> ShippingProvider:
    return ShippingProvider.objects.create(kind=ShippingProviderKind.FREIGHT, title="باربری", description="با ما تماس بگیرید.")


@pytest.fixture
def bulky(freight):
    return ProductFactory(price=100_000, stock=5, weight_grams=50_000, shipping_mode=ShippingMode.SPECIAL, special_shipping_provider=freight)


def _quote(api, address) -> dict:
    return api.post("/api/shop/checkout/quote/", {"address_id": address.pk}, format="json").json()["data"]


def test_default_products_never_offer_freight(api, address, product, shipping, freight) -> None:
    api.post("/api/cart/items/", {"product_id": product.pk, "quantity": 1}, format="json")
    data = _quote(api, address)
    assert [o["title"] for o in data["shipping_options"]] == ["پست"]
    assert data["shipping_needs_coordination"] is False


def test_special_product_forces_freight_with_its_explanation(api, address, bulky, shipping) -> None:
    api.post("/api/cart/items/", {"product_id": bulky.pk, "quantity": 1}, format="json")
    data = _quote(api, address)
    assert [(o["title"], o["amount"], o["needs_coordination"], o["note"]) for o in data["shipping_options"]] == [("باربری", 0, True, "با ما تماس بگیرید.")]
    assert data["shipping_needs_coordination"] is True and data["shipping_cost"] == 0
    assert data["shipping_message"] == "با ما تماس بگیرید."


def test_freight_order_is_flagged_and_charges_no_shipping(api, address, bulky, shipping, gateway) -> None:
    api.post("/api/cart/items/", {"product_id": bulky.pk, "quantity": 1}, format="json")
    response = api.post("/api/shop/checkout/", {"address_id": address.pk, "shipping_provider_id": shipping.pk}, format="json")
    assert response.status_code == 201
    from apps.orders.models import Order

    order = Order.objects.get()
    assert order.shipping_needs_coordination and order.shipping_cost == 0 and order.shipping_provider == "باربری"
