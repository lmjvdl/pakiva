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


@pytest.fixture
def pickup(shipping) -> ShippingProvider:
    return ShippingProvider.objects.get(kind=ShippingProviderKind.PICKUP)


@pytest.fixture
def store(db) -> None:
    from apps.shipping.models import ShippingOrigin

    origin = ShippingOrigin.load()
    origin.address_line = "خیابان ولیعصر، پلاک ۱۰"
    origin.save()


@pytest.mark.django_db
def test_pickup_is_hidden_until_the_store_address_is_set(api, address, product, pickup) -> None:
    fill_cart(api, product)
    assert [o["title"] for o in _quote(api, address)["shipping_options"]] == ["پست"]
    assert _quote(api, address, shipping_provider_id=pickup.pk)["shipping_provider"] == "پست"
    refused = api.post("/api/shop/checkout/", {"address_id": address.pk, "shipping_provider_id": pickup.pk, "pickup_confirmed": True}, format="json")
    assert refused.status_code == 503


@pytest.mark.django_db
def test_pickup_is_free_and_shows_address_and_hours(api, address, product, pickup, store) -> None:
    fill_cart(api, product)
    data = _quote(api, address, shipping_provider_id=pickup.pk)
    assert data["shipping_cost"] == 0 and data["total"] == 160_000 + 4_000
    assert data["pickup"]["address"].endswith("خیابان ولیعصر، پلاک ۱۰")
    assert data["pickup"]["hours"] == [{"from": "09:00", "to": "14:00"}, {"from": "16:00", "to": "21:00"}]
    assert data["pickup"]["confirm_label"] and _quote(api, address)["pickup"] is None


@pytest.mark.django_db
def test_pickup_checkout_needs_confirmation_and_ships_nothing(api, address, product, pickup, store, gateway) -> None:
    from unittest.mock import patch

    from apps.orders.services.status import mark_order_paid

    fill_cart(api, product)
    body = {"address_id": address.pk, "shipping_provider_id": pickup.pk}
    refused = api.post("/api/shop/checkout/", body, format="json")
    assert refused.status_code == 400 and Order.objects.count() == 0
    created = api.post("/api/shop/checkout/", {**body, "pickup_confirmed": True}, format="json")
    assert created.status_code == 201, created.json()
    order = Order.objects.get()
    assert order.shipping_is_pickup and order.shipping_cost == 0
    detail = api.get(f"/api/shop/orders/{order.number}/").json()["data"]
    assert detail["shipping_is_pickup"] and detail["pickup"]["hours"]
    with patch("celery_tasks.shipping.register_parcel.delay") as register:
        mark_order_paid(order.pk)
    register.assert_not_called()
