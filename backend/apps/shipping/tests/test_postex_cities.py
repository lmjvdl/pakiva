from unittest.mock import patch

import pytest

from apps.geo.tests.helpers import tehran_city
from apps.shipping.models import CarrierCity
from apps.shipping.services.postex_cities import CARRIER, sync_postex_cities

PROVINCES = [{"province_code": 1, "province_name": "تهران"}, {"province_code": 99, "province_name": "ناشناخته"}]
CITIES = [{"city_code": 1, "city_name": "تهران"}, {"city_code": 114, "city_name": "ری"}]


def _fake_get(path: str) -> list[dict]:
    return PROVINCES if path.endswith("/provinces") else CITIES


@pytest.mark.django_db
def test_sync_maps_cities_by_name_and_is_rerunnable() -> None:
    city = tehran_city()
    with patch("apps.shipping.services.postex_cities._get", side_effect=_fake_get):
        first = sync_postex_cities()
        second = sync_postex_cities()
    assert CarrierCity.objects.get(carrier=CARRIER, city=city).code == 1
    assert CarrierCity.objects.filter(carrier=CARRIER).count() == first.matched == second.matched
    assert first.unmatched and all(name.startswith("تهران/") for name in first.unmatched)
