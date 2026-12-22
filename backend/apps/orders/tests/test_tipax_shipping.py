import importlib

import pytest
from django.apps import apps as django_apps

from apps.catalog.models import ShippingMode
from apps.catalog.tests.factories import ProductFactory
from apps.orders.models import Order
from apps.orders.tests.test_checkout_flow import fill_cart
from apps.shipping.models import ShippingProvider, ShippingProviderKind


def _fixed(title: str, **extra) -> ShippingProvider:
    return ShippingProvider.objects.create(kind=ShippingProviderKind.FIXED, title=title, **extra)


@pytest.fixture
def tipax(shipping) -> ShippingProvider:
    return _fixed("Tipax", base_cost=90_000, is_tipax=True)


@pytest.fixture
def tipax_cod(shipping) -> ShippingProvider:
    return _fixed("Tipax COD", pay_on_delivery=True, is_tipax=True)


@pytest.fixture
def freight(db) -> ShippingProvider:
    return ShippingProvider.objects.create(kind=ShippingProviderKind.FREIGHT, title="Freight", description="Call us")


@pytest.fixture
def screen(db):
    return ProductFactory(price=100_000, stock=5, shipping_mode=ShippingMode.TIPAX)


@pytest.fixture
def cooler(freight):
    return ProductFactory(price=100_000, stock=5, shipping_mode=ShippingMode.FREIGHT_TIPAX, special_shipping_provider=freight)


def _titles(api, address) -> list[str]:
    response = api.post("/api/shop/checkout/quote/", {"address_id": address.pk}, format="json")
    return [option["title"] for option in response.json()["data"]["shipping_options"]]


def _order(api, address, provider_id: int | None = None):
    payload = {"address_id": address.pk} | ({"shipping_provider_id": provider_id} if provider_id else {})
    return api.post("/api/shop/checkout/", payload, format="json")


def test_tipax_product_offers_both_tipax_methods_only(api, address, screen, tipax, tipax_cod, freight) -> None:
    fill_cart(api, screen)
    assert _titles(api, address) == ["Tipax", "Tipax COD"]


def test_tipax_product_limits_the_whole_cart(api, address, product, screen, tipax_cod) -> None:
    fill_cart(api, product)
    fill_cart(api, screen)
    assert _titles(api, address) == ["Tipax COD"]


def test_tipax_order_rejects_post_and_accepts_tipax(api, address, screen, shipping, tipax_cod, gateway) -> None:
    fill_cart(api, screen)
    assert _order(api, address, shipping.pk).status_code == 503
    assert not Order.objects.exists()
    assert _order(api, address, tipax_cod.pk).status_code == 201
    assert Order.objects.get().shipping_provider == "Tipax COD"


def test_inactive_tipax_is_never_offered(api, address, screen, tipax_cod) -> None:
    _fixed("Off", is_active=False, is_tipax=True)
    fill_cart(api, screen)
    assert _titles(api, address) == ["Tipax COD"]


def test_freight_or_tipax_product_offers_both(api, address, cooler, tipax_cod) -> None:
    fill_cart(api, cooler)
    assert _titles(api, address) == ["Tipax COD", "Freight"]


@pytest.mark.parametrize(("choice", "coordinated"), [("freight", True), ("tipax_cod", False), (None, False)])
def test_freight_or_tipax_order_keeps_the_choice(request, api, address, cooler, tipax_cod, gateway, choice, coordinated) -> None:
    fill_cart(api, cooler)
    provider = request.getfixturevalue(choice) if choice else tipax_cod
    assert _order(api, address, provider.pk if choice else None).status_code == 201
    order = Order.objects.get()
    assert (order.shipping_provider, order.shipping_needs_coordination) == (provider.title, coordinated)


def test_freight_only_product_still_wins(api, address, freight, cooler, screen, tipax) -> None:
    fill_cart(api, cooler)
    fill_cart(api, screen)
    fill_cart(api, ProductFactory(stock=5, shipping_mode=ShippingMode.SPECIAL, special_shipping_provider=freight))
    assert _titles(api, address) == ["Freight"]


def test_special_product_without_a_method_keeps_the_default_methods(api, address, shipping, tipax) -> None:
    fill_cart(api, ProductFactory(stock=5, shipping_mode=ShippingMode.SPECIAL))
    assert _titles(api, address) == ["پست", "Tipax"]


def test_migration_flags_only_existing_tipax_methods(shipping) -> None:
    cod, regular = _fixed("تیپاکس پس‌کرایه"), _fixed("تیپاکس", is_active=False)
    importlib.import_module("apps.shipping.migrations.0016_mark_tipax_providers").mark(django_apps, None)
    assert set(ShippingProvider.objects.filter(is_tipax=True)) == {cod, regular}
    regular.refresh_from_db()
    assert regular.is_active is False
