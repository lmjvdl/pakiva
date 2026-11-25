import pytest
from django.core.cache import cache
from rest_framework.test import APIClient

from apps.accounts.models import User
from apps.marketplace.models import Marketplace


@pytest.fixture(autouse=True)
def _clear() -> None:
    cache.clear()


@pytest.fixture
def mp(db) -> Marketplace:
    return Marketplace.objects.create(name="ترب", slug="torob", kind="torob", price_unit="toman")


@pytest.fixture
def admin(db) -> APIClient:
    client = APIClient()
    client.force_authenticate(User.objects.create_superuser(username="root", password="pw-123456"))
    return client


def feed(client: APIClient, mp: Marketplace, **params):
    return client.get(f"/api/marketplace/feed/{mp.slug}/", {"token": mp.token, **params})
