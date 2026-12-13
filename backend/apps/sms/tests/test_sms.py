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


@pytest.mark.django_db
def test_ippanel_pattern_and_plain_payloads() -> None:
    from apps.sms.services.send import placeholders, provider_pattern_text

    SmsProvider.objects.create(kind=SmsProviderKind.IPPANEL, title="I", api_key="tok", sender="3000505", is_default=True)
    SmsTemplate.objects.update_or_create(key="otp_login", defaults={"title": "t", "body": "کد {code}", "pattern_code": "abc123"})
    ok = MagicMock(status_code=200, text="{}")
    ok.json.return_value = {"meta": {"status": True}}
    with patch("apps.sms.services.backends.httpx.post", return_value=ok) as post:
        send_template("otp_login", "09120000000", code="123456")
        send_message("09120000000", "plain text")
    pattern_call, plain_call = post.call_args_list
    assert pattern_call.kwargs["headers"]["Authorization"] == "tok"
    assert pattern_call.kwargs["json"] == {
        "sending_type": "pattern", "from_number": "+3000505", "code": "abc123",
        "recipients": ["+989120000000"], "params": {"code": "123456"},
    }
    assert plain_call.kwargs["json"]["sending_type"] == "webservice"
    assert plain_call.kwargs["json"]["params"] == {"recipients": ["+989120000000"]}
    assert placeholders("a {x} {y} {x}") == ["x", "y"]
    assert provider_pattern_text("کد {code}") == "کد %code%"


@pytest.mark.django_db
def test_ippanel_rejection_is_logged_as_failure() -> None:
    SmsProvider.objects.create(kind=SmsProviderKind.IPPANEL, title="I", api_key="tok", sender="+983000505", is_default=True)
    rejected = MagicMock(status_code=422, text="bad")
    rejected.json.return_value = {"meta": {"status": False}}
    with patch("apps.sms.services.backends.httpx.post", return_value=rejected):
        assert not send_message("09120000000", "x")
    assert SmsLog.objects.get().success is False


@pytest.mark.django_db
def test_admin_template_goes_to_active_recipients_and_respects_quiet_window() -> None:
    from apps.sms.models import SmsAdminRecipient
    from apps.sms.services.send import send_admin_template

    SmsAdminRecipient.objects.create(title="A", mobile="09120000001")
    SmsAdminRecipient.objects.create(title="B", mobile="09120000002", is_active=False)
    send_admin_template("low_stock_admin", quiet_key="p1", product="یخچال", stock=1)
    send_admin_template("low_stock_admin", quiet_key="p1", product="یخچال", stock=1)
    assert list(SmsLog.objects.values_list("mobile", flat=True)) == ["09120000001"]
    assert "یخچال" in SmsLog.objects.get().text


@pytest.mark.django_db
def test_log_delivery_tells_simulated_from_really_sent() -> None:
    from apps.sms.serializers.provider import SmsLogSerializer

    send_message("09120000000", "no provider configured")
    simulated = SmsLog.objects.get()
    assert simulated.provider_kind == "console"
    assert SmsLogSerializer(simulated).data["delivery"] == "simulated"

    SmsProvider.objects.create(kind=SmsProviderKind.KAVENEGAR, title="K", api_key="secret", is_default=True)
    with patch("apps.sms.services.backends.httpx.post", return_value=MagicMock(status_code=200, text="{}")):
        send_message("09120000000", "real")
    with patch("apps.sms.services.backends.httpx.post", return_value=MagicMock(status_code=500, text="boom")):
        send_message("09120000000", "bad")
    deliveries = [SmsLogSerializer(log).data["delivery"] for log in SmsLog.objects.order_by("id")]
    assert deliveries == ["simulated", "sent", "failed"]


@pytest.mark.django_db
def test_log_list_filters_by_delivery() -> None:
    root = APIClient()
    root.force_authenticate(User.objects.create_superuser(username="root", password="pw-123456"))
    SmsLog.objects.create(mobile="09120000000", text="a", provider="console", provider_kind="console", success=True)
    SmsLog.objects.create(mobile="09120000000", text="b", provider="K", provider_kind="kavenegar", success=True)
    SmsLog.objects.create(mobile="09120000000", text="c", provider="K", provider_kind="kavenegar", success=False)
    for delivery, text in (("simulated", "a"), ("sent", "b"), ("failed", "c")):
        rows = root.get(f"/api/admin/sms/logs/?delivery={delivery}").json()["data"]
        rows = rows["results"] if isinstance(rows, dict) else rows
        assert [row["text"] for row in rows] == [text]


def test_login_code_sms_ends_with_the_web_otp_line() -> None:
    """Android Chrome fills the code only when the last line reads `@<host> #<code>`."""
    from apps.sms.default_templates import DEFAULT_TEMPLATES

    body = DEFAULT_TEMPLATES["otp_login"][2]
    assert body.rstrip().splitlines()[-1] == "@homeplusb.ir #{code}"


def test_feedback_reply_uses_a_non_numeric_variable_name() -> None:
    """Feedback references are alphanumeric, while ippanel types a variable called `code` as a number."""
    from apps.sms.default_templates import DEFAULT_TEMPLATES
    from apps.sms.services.send import placeholders

    assert placeholders(DEFAULT_TEMPLATES["feedback_reply"][2]) == ["tracking_code"]
