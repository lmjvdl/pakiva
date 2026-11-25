import pytest

from apps.accounts.models import User


@pytest.mark.django_db
def test_superuser_can_login(client, superuser) -> None:
    response = client.post("/api/admin/auth/login/", {"username": "root", "password": "pw-123456"})
    assert response.status_code == 200
    assert "access" in response.json()["data"]


@pytest.mark.django_db
def test_non_superuser_cannot_login(client) -> None:
    User.objects.create_user(username="staff", password="pw-123456", is_staff=True)
    response = client.post("/api/admin/auth/login/", {"username": "staff", "password": "pw-123456"})
    assert response.status_code == 401


@pytest.mark.django_db
def test_wrong_password(client, superuser) -> None:
    response = client.post("/api/admin/auth/login/", {"username": "root", "password": "bad"})
    assert response.status_code == 401
    assert response.json()["message"]
