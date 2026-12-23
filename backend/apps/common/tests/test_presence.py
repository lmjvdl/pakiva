import pytest
from rest_framework.test import APIClient

from apps.common import presence


@pytest.fixture(autouse=True)
def _clean() -> None:
    presence.reset_local()


@pytest.mark.django_db
def test_pings_are_counted_once_per_visitor() -> None:
    client = APIClient()
    assert client.post("/api/presence/ping/", {"id": "visitor-aaaa-1111"}, format="json").status_code == 200
    client.post("/api/presence/ping/", {"id": "visitor-aaaa-1111"}, format="json")
    client.post("/api/presence/ping/", {"id": "visitor-bbbb-2222"}, format="json")
    assert presence.online_count() == 2


@pytest.mark.django_db
def test_ping_rejects_a_malformed_id() -> None:
    assert APIClient().post("/api/presence/ping/", {"id": "x"}, format="json").status_code == 400


def test_stale_visitors_expire(monkeypatch) -> None:
    presence.touch("visitor-old-000000")
    now = presence.time.time()
    monkeypatch.setattr(presence.time, "time", lambda: now + presence.WINDOW_SECONDS + 5)
    assert presence.online_count() == 0
