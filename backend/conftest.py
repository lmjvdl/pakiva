import pytest
from django.core.cache import cache


@pytest.fixture(autouse=True)
def _isolate_cache() -> None:
    """Cached data must never leak between tests."""
    cache.clear()
