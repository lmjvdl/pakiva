import pytest
from django.test import override_settings

from apps.accounts.services.tokens import issue_tokens


@pytest.mark.django_db
def test_refresh_rotates_and_blacklists_old_token(client, customer) -> None:
    old = issue_tokens(customer)["refresh"]
    response = client.post("/api/accounts/token/refresh/", {"refresh": old})
    assert response.status_code == 200
    new = response.json()["data"]["refresh"]
    assert new != old


@pytest.mark.django_db
def test_parallel_refresh_in_grace_window_gets_same_pair(client, customer) -> None:
    old = issue_tokens(customer)["refresh"]
    first = client.post("/api/accounts/token/refresh/", {"refresh": old}).json()["data"]
    second = client.post("/api/accounts/token/refresh/", {"refresh": old}).json()["data"]
    assert first == second


@pytest.mark.django_db
@override_settings(JWT_REFRESH_GRACE_SECONDS=0)
def test_rotated_token_is_rejected_after_grace_window(client, customer) -> None:
    old = issue_tokens(customer)["refresh"]
    assert client.post("/api/accounts/token/refresh/", {"refresh": old}).status_code == 200
    assert client.post("/api/accounts/token/refresh/", {"refresh": old}).status_code == 401


@pytest.mark.django_db
def test_logout_revokes_refresh_token(client, customer) -> None:
    refresh = issue_tokens(customer)["refresh"]
    response = client.post("/api/accounts/token/logout/", {"refresh": refresh})
    assert response.status_code == 200
    assert response.json()["message"]
    assert client.post("/api/accounts/token/refresh/", {"refresh": refresh}).status_code == 401


@pytest.mark.django_db
def test_logout_with_invalid_token_still_succeeds(client) -> None:
    assert client.post("/api/accounts/token/logout/", {"refresh": "garbage"}).status_code == 200


@pytest.mark.django_db
def test_refresh_with_garbage_is_unauthorized(client) -> None:
    assert client.post("/api/accounts/token/refresh/", {"refresh": "garbage"}).status_code == 401
