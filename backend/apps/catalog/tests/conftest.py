import pytest
from django.core.cache import cache
from rest_framework.test import APIClient

from apps.accounts.models import User


@pytest.fixture(autouse=True)
def _clear_cache() -> None:
    cache.clear()


@pytest.fixture
def client() -> APIClient:
    return APIClient()


@pytest.fixture
def admin_client(db) -> APIClient:
    api = APIClient()
    api.force_authenticate(User.objects.create_superuser(username="root", password="pw-123456"))
    return api
