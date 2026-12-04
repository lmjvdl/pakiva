from dataclasses import dataclass, field

import httpx
from django.conf import settings
from django.db import transaction

from apps.geo.models import City, Province
from apps.geo.services.matching import normalize_name
from apps.shipping.models import CarrierCity

CARRIER = "postex"


@dataclass
class CitySyncResult:
    matched: int = 0
    unmatched: list[str] = field(default_factory=list)


def _get(path: str) -> list[dict]:
    response = httpx.get(f"{settings.POSTEX_API_URL.rstrip('/')}{path}", timeout=settings.EXTERNAL_HTTP_TIMEOUT)
    response.raise_for_status()
    return response.json()


def _sync_province(province: Province, remote_code: int, result: CitySyncResult) -> None:
    remote = {normalize_name(row["city_name"]): row["city_code"] for row in _get(f"/api/v1/locality/cities/to/{remote_code}")}
    for city in City.objects.filter(province=province):
        code = remote.get(normalize_name(city.name))
        if code is None:
            result.unmatched.append(f"{province.name}/{city.name}")
            continue
        CarrierCity.objects.update_or_create(carrier=CARRIER, city=city, defaults={"code": code})
        result.matched += 1


@transaction.atomic
def sync_postex_cities() -> CitySyncResult:
    """Map our cities to Postex city ids by (normalized) name within each province."""
    result = CitySyncResult()
    ours = {normalize_name(p.name): p for p in Province.objects.all()}
    for row in _get("/api/v1/locality/provinces"):
        province = ours.get(normalize_name(row["province_name"]))
        if province is not None:
            _sync_province(province, row["province_code"], result)
    return result
