import pytest
from rest_framework.test import APIClient

from apps.accounts.models import User


@pytest.mark.django_db
def test_api_security_headers_and_private_no_store() -> None:
    public = APIClient().get("/api/catalog/categories/")
    assert public["Content-Security-Policy"].startswith("default-src 'none'")
    assert "geolocation=()" in public["Permissions-Policy"] and public["X-Content-Type-Options"] == "nosniff"
    assert "no-store" not in public.get("Cache-Control", "")
    user = User.objects.create_user(username="u", mobile="09120000007")
    api = APIClient()
    api.force_authenticate(user)
    assert api.get("/api/accounts/me/")["Cache-Control"] == "no-store"
    assert api.get("/api/cart/")["Cache-Control"] == "no-store"


@pytest.mark.django_db
def test_real_ip_only_trusted_behind_proxy(settings) -> None:
    from apps.common.middleware import RealIpMiddleware
    from django.test import RequestFactory

    request = RequestFactory().get("/", HTTP_X_REAL_IP="203.0.113.9", REMOTE_ADDR="10.0.0.1")
    settings.TRUST_PROXY_HEADERS = False
    RealIpMiddleware(lambda r: r)(request)
    assert request.META["REMOTE_ADDR"] == "10.0.0.1"
    settings.TRUST_PROXY_HEADERS = True
    RealIpMiddleware(lambda r: r)(request)
    assert request.META["REMOTE_ADDR"] == "203.0.113.9"


@pytest.mark.django_db
def test_admin_login_lockout_and_reset(settings) -> None:
    settings.ADMIN_LOGIN_MAX_FAILURES = 3
    settings.REST_FRAMEWORK = {**settings.REST_FRAMEWORK, "DEFAULT_THROTTLE_RATES": {**settings.REST_FRAMEWORK["DEFAULT_THROTTLE_RATES"], "login": "1000/min"}}
    User.objects.create_superuser(username="root", password="pw-123456")
    client = APIClient()
    bad = {"username": "root", "password": "nope"}
    for _ in range(3):
        assert client.post("/api/admin/auth/login/", bad).status_code == 401
    locked = client.post("/api/admin/auth/login/", {"username": "root", "password": "pw-123456"})
    assert locked.status_code == 429 and locked.json()["message"]
    # another username/IP is unaffected
    User.objects.create_superuser(username="other", password="pw-123456")
    assert client.post("/api/admin/auth/login/", {"username": "other", "password": "pw-123456"}).status_code == 200
