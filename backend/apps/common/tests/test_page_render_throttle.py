"""Storefront page renders are not rate limited; visitors are, whatever headers they send."""
import pytest
from django.core.cache import cache
from rest_framework.test import APIClient

from apps.common.throttles import VisitorAnonThrottle

URL = "/api/catalog/brands/"
MARKER = {"HTTP_X_PAGE_RENDER": "1"}


@pytest.fixture(autouse=True)
def small_limit(monkeypatch):
    cache.clear()
    monkeypatch.setattr(VisitorAnonThrottle, "rate", "2/min", raising=False)
    yield
    cache.clear()


def statuses(**headers) -> list[int]:
    client = APIClient()
    return [client.get(URL, **headers).status_code for _ in range(4)]


@pytest.mark.django_db
def test_page_renders_are_not_limited():
    assert statuses(**MARKER) == [200, 200, 200, 200]


@pytest.mark.django_db
def test_visitors_are_limited():
    assert statuses(HTTP_X_REAL_IP="5.6.7.8") == [200, 200, 429, 429]


@pytest.mark.django_db
def test_a_visitor_cannot_claim_to_be_a_page_render():
    assert statuses(HTTP_X_REAL_IP="5.6.7.8", **MARKER) == [200, 200, 429, 429]


@pytest.mark.django_db
def test_writes_are_limited_even_with_the_marker():
    client = APIClient()
    codes = [client.post(URL, {}, format="json", **MARKER).status_code for _ in range(4)]
    assert codes[2:] == [429, 429]
