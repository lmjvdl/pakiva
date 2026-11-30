import pytest
from rest_framework.test import APIClient

from apps.geo.models import City, County, Province
from apps.geo.services.loader import load_divisions
from apps.geo.tests.helpers import tehran_city


@pytest.mark.django_db
def test_official_dataset_is_loaded_by_migrations() -> None:
    assert Province.objects.count() == 31
    assert County.objects.count() == 484
    assert City.objects.count() == 1481


@pytest.mark.django_db
def test_city_and_county_belong_to_the_same_province() -> None:
    assert not [c for c in City.objects.select_related("county") if c.county.province_id != c.province_id]


@pytest.mark.django_db
def test_loader_is_idempotent() -> None:
    load_divisions(Province, County, City)
    assert (Province.objects.count(), City.objects.count()) == (31, 1481)


@pytest.mark.django_db
def test_public_endpoints_list_provinces_and_their_cities() -> None:
    client = APIClient()
    provinces = client.get("/api/geo/provinces/").json()["data"]
    assert len(provinces) == 31 and {"id", "code", "name", "slug"} <= set(provinces[0])
    tehran = tehran_city()
    cities = client.get(f"/api/geo/provinces/{tehran.province_id}/cities/").json()["data"]
    assert tehran.pk in {c["id"] for c in cities}
    assert client.get("/api/geo/provinces/0/cities/").json()["data"] == []
