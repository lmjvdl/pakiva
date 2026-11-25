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
