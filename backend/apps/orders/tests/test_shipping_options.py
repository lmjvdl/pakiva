import pytest

from apps.orders.models import Order
from apps.orders.tests.test_checkout_flow import fill_cart
from apps.shipping.models import ShippingProvider, ShippingProviderKind


@pytest.fixture
def express(shipping) -> ShippingProvider:
    return ShippingProvider.objects.create(kind=ShippingProviderKind.FIXED, title="تیپاکس", base_cost=90_000, per_kg_cost=0)


def _quote(api, address, **extra) -> dict:
    response = api.post("/api/shop/checkout/quote/", {"address_id": address.pk, **extra}, format="json")
    assert response.status_code == 200, response.json()
    return response.json()["data"]


@pytest.mark.django_db
def test_quote_lists_every_active_option_default_first(api, address, product, shipping, express) -> None:
    fill_cart(api, product)
    ShippingProvider.objects.create(kind=ShippingProviderKind.FIXED, title="غیرفعال", is_active=False)
    data = _quote(api, address)
    assert [(o["title"], o["amount"]) for o in data["shipping_options"]] == [("پست", 40_000), ("تیپاکس", 90_000)]
    assert data["shipping_provider_id"] == shipping.pk and data["shipping_cost"] == 40_000


@pytest.mark.django_db
def test_chosen_option_is_priced_into_total(api, address, product, shipping, express) -> None:
    fill_cart(api, product)
    data = _quote(api, address, shipping_provider_id=express.pk)
    assert data["shipping_provider"] == "تیپاکس" and data["shipping_cost"] == 90_000
    assert data["total"] == 160_000 + 4_000 + 90_000


@pytest.mark.django_db
def test_checkout_stores_the_chosen_provider(api, address, product, shipping, express, gateway) -> None:
    fill_cart(api, product)
    response = api.post("/api/shop/checkout/", {"address_id": address.pk, "shipping_provider_id": express.pk}, format="json")
    assert response.status_code == 201, response.json()
    order = Order.objects.get(number=response.json()["data"]["order_number"])
    assert order.shipping_provider == "تیپاکس" and order.shipping_cost == 90_000 and order.shipping_provider_ref_id == express.pk


@pytest.mark.django_db
def test_unknown_or_inactive_choice_is_rejected_at_checkout(api, address, product, shipping, gateway) -> None:
    fill_cart(api, product)
    inactive = ShippingProvider.objects.create(kind=ShippingProviderKind.FIXED, title="x", is_active=False)
    for provider_id in (inactive.pk, 99_999):
        response = api.post("/api/shop/checkout/", {"address_id": address.pk, "shipping_provider_id": provider_id}, format="json")
        assert response.status_code == 503
    assert not Order.objects.exists()


@pytest.mark.django_db
def test_failing_provider_is_left_out_of_options(api, address, product, shipping) -> None:
    ShippingProvider.objects.create(
        kind=ShippingProviderKind.POSTEX, title="پستکس", courier_code="POSTEX_EXPRESS", service_type="DGX_STANDARD", box_type_id=7,
    )
    fill_cart(api, product)
    data = _quote(api, address)
    assert [o["title"] for o in data["shipping_options"]] == ["پست"]


@pytest.mark.django_db
def test_options_are_quoted_concurrently(api, address, product, shipping) -> None:
    import threading
    import time
    from unittest.mock import MagicMock, patch

    from apps.geo.tests.helpers import tehran_city
    from apps.shipping.models import CarrierCity, ShippingOrigin
    from apps.shipping.services.postex_cities import CARRIER

    city = tehran_city()
    origin = ShippingOrigin.load()
    origin.province, origin.city = city.province, city
    origin.save()
    CarrierCity.objects.create(carrier=CARRIER, city=city, code=1)
    for name in ("الف", "ب", "ج"):
        ShippingProvider.objects.create(
            kind=ShippingProviderKind.POSTEX, title=name, courier_code=name, service_type="X", box_type_id=7,
        )
    threads: set[int] = set()

    def slow_post(*args, **kwargs):
        threads.add(threading.get_ident())
        time.sleep(0.3)
        response = MagicMock()
        response.json.return_value = {"shipping_price": 50_000}
        return response

    fill_cart(api, product)
    started = time.monotonic()
    with patch("apps.shipping.services.postex.httpx.post", side_effect=slow_post):
        data = _quote(api, address)
    assert len(data["shipping_options"]) == 4
    assert len(threads) == 3 and time.monotonic() - started < 0.8
