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
def customer(db) -> User:
    return User.objects.create(username="09120000000", mobile="09120000000")


@pytest.fixture
def superuser(db) -> User:
    return User.objects.create_superuser(username="root", password="pw-123456")


@pytest.fixture
def auth_client(customer: User) -> APIClient:
    api = APIClient()
    api.force_authenticate(customer)
    return api
