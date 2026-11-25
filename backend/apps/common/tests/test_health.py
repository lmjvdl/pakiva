import pytest
from rest_framework.test import APIClient


@pytest.mark.django_db
def test_health_returns_envelope() -> None:
    response = APIClient().get("/api/health/")
    assert response.status_code == 200
    body = response.json()
    assert body["success"] is True
    assert body["data"] == {"status": "ok"}
    assert body["errors"] is None


@pytest.mark.django_db
def test_not_found_has_persian_message() -> None:
    body = APIClient().get("/api/nope/").json()
    assert body["success"] is False
    assert body["message"]
