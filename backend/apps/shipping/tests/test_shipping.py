import pytest
from unittest.mock import MagicMock, patch
import httpx

from apps.accounts.models import Address, User
from apps.common.exceptions import DomainError
from apps.geo.tests.helpers import tehran_city
from apps.shipping.models import ShippingProvider, ShippingProviderKind
from apps.shipping.services.parcel import Parcel
from apps.shipping.services.quote import quote_shipping


def _parcel(weight_grams: int) -> Parcel:
    return Parcel(weight_grams, 30, 20, 10)


@pytest.fixture
def address(db) -> Address:
    city = tehran_city()
    user = User.objects.create(username="u", mobile="09120000001")
    return Address.objects.create(user=user, title="t", receiver_name="r", receiver_mobile="09120000001", province=city.province, city=city, postal_code="1234567890", address_line="a")


@pytest.mark.django_db
def test_fixed_rate_and_free_threshold(address) -> None:
    ShippingProvider.objects.create(kind=ShippingProviderKind.FIXED, title="f", is_default=True, base_cost=20_000, per_kg_cost=5_000, free_over=1_000_000)
    assert quote_shipping(address, 100_000, _parcel(1500)).amount == 20_000 + 2 * 5_000
    assert quote_shipping(address, 1_000_000, _parcel(1500)).amount == 0


@pytest.mark.django_db
def test_no_provider_raises(address) -> None:
    with pytest.raises(DomainError):
        quote_shipping(address, 1, _parcel(1))


@pytest.mark.django_db
def test_external_provider_success_fallback_and_failure(address) -> None:
    provider = ShippingProvider.objects.create(kind=ShippingProviderKind.HTTP_JSON, title="e", is_default=True, endpoint="https://example.test/price", fallback_cost=77_000)
    ok = MagicMock()
    ok.json.return_value = {"price": 55_000}
    with patch("apps.shipping.services.quote.httpx.post", return_value=ok):
        assert quote_shipping(address, 1, _parcel(1)).amount == 55_000
    with patch("apps.shipping.services.quote.httpx.post", side_effect=httpx.ConnectError("down")):
        assert quote_shipping(address, 1, _parcel(1)).amount == 77_000
        provider.fallback_cost = 0
        provider.save()
        with pytest.raises(DomainError):
            quote_shipping(address, 1, _parcel(1))
