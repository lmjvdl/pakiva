from unittest.mock import MagicMock, patch

import httpx
import pytest

from apps.accounts.models import Address, User
from apps.common.exceptions import DomainError
from apps.geo.models import City
from apps.geo.tests.helpers import tehran_city
from apps.shipping.messages import CITY_UNSUPPORTED
from apps.shipping.models import CarrierCity, ShippingOrigin, ShippingProvider, ShippingProviderKind
from apps.shipping.services.postex_cities import CARRIER
from apps.shipping.services.parcel import Parcel
from apps.shipping.services.quote import quote_shipping

POST = "apps.shipping.services.postex.httpx.post"


def _parcel(weight_grams: int) -> Parcel:
    return Parcel(weight_grams, 35, 30, 40)


def _address(city: City) -> Address:
    user = User.objects.create(username="u", mobile="09120000001")
    return Address.objects.create(user=user, title="t", receiver_name="r", receiver_mobile="09120000001", province=city.province, city=city, postal_code="1234567890", address_line="a")


@pytest.fixture
def setup(db):
    origin_city = tehran_city()
    destination = City.objects.filter(province=origin_city.province).exclude(pk=origin_city.pk).first()
    origin = ShippingOrigin.load()
    origin.province, origin.city = origin_city.province, origin_city
    origin.save()
    CarrierCity.objects.create(carrier=CARRIER, city=origin_city, code=1)
    CarrierCity.objects.create(carrier=CARRIER, city=destination, code=259)
    provider = ShippingProvider.objects.create(
        kind=ShippingProviderKind.POSTEX, title="پست پیشتاز", is_default=True, courier_code="IR_POST", service_type="EXPRESS",
        box_type_id=9,
    )
    return provider, _address(destination), destination


def _ok(price: int) -> MagicMock:
    response = MagicMock()
    response.json.return_value = {"shipping_price": price, "pickup_price": 3_000_000}
    return response


@pytest.mark.django_db
def test_quote_sends_mapped_codes_and_returns_shipping_price(setup, settings) -> None:
    settings.POSTEX_API_KEY = "test-key"
    _, address, _ = setup
    with patch(POST, return_value=_ok(2_549_360)) as post:
        quote = quote_shipping(address, 5_000_000, _parcel(5_000))
    assert quote.amount == 254_936
    body = post.call_args.kwargs["json"]
    assert (body["from_city_code"], body["parcels"][0]["to_city_code"]) == (1, 259)
    assert body["courier"] == {"courier_code": "IR_POST", "service_type": "EXPRESS"}
    properties = body["parcels"][0]["parcel_properties"]
    assert (properties["total_weight"], properties["length"], properties["width"], properties["height"]) == (5_000, 35, 30, 40)
    assert properties["total_value"] == 50_000_000
    assert post.call_args.kwargs["headers"] == {"x-api-key": "test-key"}


@pytest.mark.django_db
def test_failure_uses_fallback_or_blocks_checkout(setup) -> None:
    provider, address, _ = setup
    with patch(POST, side_effect=httpx.ConnectError("down")):
        with pytest.raises(DomainError):
            quote_shipping(address, 1, _parcel(1))
        provider.fallback_cost = 99_000
        provider.save()
        assert quote_shipping(address, 1, _parcel(1)).amount == 99_000


@pytest.mark.django_db
def test_unmapped_destination_city_is_reported(setup) -> None:
    _, address, destination = setup
    CarrierCity.objects.filter(city=destination).delete()
    with pytest.raises(DomainError) as error:
        quote_shipping(address, 1, _parcel(1))
    assert str(error.value.detail) == CITY_UNSUPPORTED


@pytest.mark.django_db
def test_unset_origin_blocks_quote(setup) -> None:
    _, address, _ = setup
    ShippingOrigin.objects.update(city=None)
    with pytest.raises(DomainError):
        quote_shipping(address, 1, _parcel(1))


@pytest.mark.django_db
def test_provider_origin_city_code_overrides_the_shop_city(setup) -> None:
    provider, address, _ = setup
    provider.origin_city_code = 236
    provider.save()
    ShippingOrigin.objects.update(city=None)
    with patch(POST, return_value=_ok(1)) as post:
        quote_shipping(address, 1, _parcel(1))
    assert post.call_args.kwargs["json"]["from_city_code"] == 236
