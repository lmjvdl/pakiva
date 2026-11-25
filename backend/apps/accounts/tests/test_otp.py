import pytest
from unittest.mock import patch

from apps.accounts.models import User

MOBILE = "09123456789"


def _request_and_capture(client) -> str:
    with patch("apps.accounts.services.otp.send_sms") as send:
        response = client.post("/api/accounts/otp/request/", {"mobile": MOBILE})
    assert response.status_code == 200
    return send.call_args.args[1].split(": ")[1]


@pytest.mark.django_db
def test_otp_flow_creates_user_and_returns_tokens(client) -> None:
    code = _request_and_capture(client)
    response = client.post("/api/accounts/otp/verify/", {"mobile": MOBILE, "code": code})
    body = response.json()
    assert response.status_code == 200 and body["success"]
    assert {"access", "refresh", "user"} <= body["data"].keys()
    assert User.objects.filter(mobile=MOBILE).exists()


@pytest.mark.django_db
def test_wrong_code_rejected_with_message(client) -> None:
    _request_and_capture(client)
    response = client.post("/api/accounts/otp/verify/", {"mobile": MOBILE, "code": "00000"})
    assert response.status_code == 400
    assert response.json()["message"]


@pytest.mark.django_db
def test_cooldown_blocks_second_request(client) -> None:
    _request_and_capture(client)
    with patch("apps.accounts.services.otp.send_sms"):
        response = client.post("/api/accounts/otp/request/", {"mobile": MOBILE})
    assert response.status_code == 429


@pytest.mark.django_db
def test_persian_digits_accepted(client) -> None:
    with patch("apps.accounts.services.otp.send_sms"):
        response = client.post("/api/accounts/otp/request/", {"mobile": "۰۹۱۲۳۴۵۶۷۸۹"})
    assert response.status_code == 200


@pytest.mark.django_db
def test_invalid_mobile_rejected(client) -> None:
    assert client.post("/api/accounts/otp/request/", {"mobile": "123"}).status_code == 400


@pytest.mark.django_db
def test_fake_mode_skips_sms_limits_and_accepts_only_the_test_code(client, settings) -> None:
    settings.OTP_FAKE_MODE, settings.OTP_FAKE_CODE = True, "12345"
    with patch("apps.accounts.services.otp.send_sms") as send:
        first = client.post("/api/accounts/otp/request/", {"mobile": MOBILE})
        second = client.post("/api/accounts/otp/request/", {"mobile": MOBILE})  # no cooldown in fake mode
    assert first.status_code == second.status_code == 200 and not send.called
    assert first.json()["data"] == {"fake_code": "12345"} and first.json()["message"]
    assert client.post("/api/accounts/otp/verify/", {"mobile": MOBILE, "code": "54321"}).status_code == 400
    ok = client.post("/api/accounts/otp/verify/", {"mobile": MOBILE, "code": "12345"})
    assert ok.status_code == 200 and "access" in ok.json()["data"] and User.objects.filter(mobile=MOBILE).exists()


@pytest.mark.django_db
def test_real_mode_never_exposes_a_code(client, settings) -> None:
    settings.OTP_FAKE_MODE = False
    with patch("apps.accounts.services.otp.send_sms"):
        response = client.post("/api/accounts/otp/request/", {"mobile": MOBILE})
    assert response.json()["data"] is None
    assert client.post("/api/accounts/otp/verify/", {"mobile": MOBILE, "code": "12345"}).status_code == 400


def test_system_check_flags_fake_otp_outside_debug(settings) -> None:
    from apps.accounts.checks import fake_otp_in_production

    settings.OTP_FAKE_MODE, settings.DEBUG = True, False
    assert [w.id for w in fake_otp_in_production(None)] == ["accounts.W001"]
    settings.DEBUG = True
    assert fake_otp_in_production(None) == []
