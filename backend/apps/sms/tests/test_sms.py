import pytest
from unittest.mock import MagicMock, patch

from apps.accounts.models import User
from apps.sms.models import SmsLog, SmsProvider, SmsProviderKind, SmsTemplate
from apps.sms.services.send import render_template, send_message, send_template
from rest_framework.test import APIClient


@pytest.mark.django_db
def test_console_fallback_logs() -> None:
    assert send_message("09120000000", "hi")
    assert SmsLog.objects.get().provider == "console"


@pytest.mark.django_db
def test_kavenegar_success_and_failure() -> None:
    SmsProvider.objects.create(kind=SmsProviderKind.KAVENEGAR, title="K", api_key="secret", is_default=True)
    ok = MagicMock(status_code=200, text="{}")
    with patch("apps.sms.services.backends.httpx.post", return_value=ok) as post:
        assert send_message("09120000000", "hello")
    assert "secret" in post.call_args.args[0]
    bad = MagicMock(status_code=500, text="boom")
    with patch("apps.sms.services.backends.httpx.post", return_value=bad):
        assert not send_message("09120000000", "hello")
    assert SmsLog.objects.filter(success=False, response="boom").exists()


@pytest.mark.django_db
def test_template_rendering_and_missing_placeholder() -> None:
    SmsTemplate.objects.create(key="t", title="t", body="سلام {name} {missing}")
    assert render_template("t", name="علی") == "سلام علی {missing}"
    SmsTemplate.objects.create(key="off", title="o", body="x", is_active=False)
    assert render_template("off") is None
    send_template("off", "09120000000")
    assert SmsLog.objects.count() == 0


@pytest.mark.django_db
def test_admin_never_returns_secrets() -> None:
    api = APIClient()
    api.force_authenticate(User.objects.create_superuser(username="root", password="pw-123456"))
    created = api.post("/api/admin/sms/providers/", {"kind": "kavenegar", "title": "K", "api_key": "top-secret"}, format="json")
    assert created.status_code == 201
    assert "top-secret" not in created.content.decode() and created.json()["data"]["has_api_key"] is True
    assert "top-secret" not in api.get("/api/admin/sms/providers/").content.decode()


@pytest.mark.django_db
def test_only_one_default_provider() -> None:
    api = APIClient()
    api.force_authenticate(User.objects.create_superuser(username="root", password="pw-123456"))
    api.post("/api/admin/sms/providers/", {"kind": "console", "title": "A", "is_default": True}, format="json")
    api.post("/api/admin/sms/providers/", {"kind": "console", "title": "B", "is_default": True}, format="json")
    assert SmsProvider.objects.filter(is_default=True).count() == 1
