import hashlib
import hmac
import secrets

from django.conf import settings
from django.core.cache import cache

from apps.accounts.models import User
from apps.accounts.services.sms import send_sms


class OtpError(Exception):
    """Raised with a Persian, user-facing message."""

    def __init__(self, message: str, http_status: int = 400) -> None:
        super().__init__(message)
        self.message = message
        self.http_status = http_status


def _key(kind: str, mobile: str) -> str:
    return f"otp:{kind}:{mobile}"


def _digest(mobile: str, code: str) -> str:
    return hmac.new(settings.SECRET_KEY.encode(), f"{mobile}:{code}".encode(), hashlib.sha256).hexdigest()


def request_otp(mobile: str) -> str | None:
    """Generate and send a code, enforcing cooldown and hourly limits.

    In fake mode nothing is sent or limited and the fixed test code is returned so the UI can show it.
    """
    from apps.common import messages

    if settings.OTP_FAKE_MODE:
        return settings.OTP_FAKE_CODE

    if cache.get(_key("cooldown", mobile)):
        raise OtpError(messages.OTP_COOLDOWN, 429)
    count = cache.get(_key("count", mobile), 0)
    if count >= settings.OTP_MAX_REQUESTS_PER_HOUR:
        raise OtpError(messages.OTP_LIMIT, 429)
    code = "".join(secrets.choice("0123456789") for _ in range(settings.OTP_LENGTH))
    cache.set(_key("code", mobile), _digest(mobile, code), settings.OTP_TTL_SECONDS)
    cache.set(_key("attempts", mobile), 0, settings.OTP_TTL_SECONDS)
    cache.set(_key("cooldown", mobile), True, settings.OTP_COOLDOWN_SECONDS)
    cache.set(_key("count", mobile), count + 1, 3600)
    send_sms(mobile, f"کد ورود شما: {code}")
    return None


def verify_otp(mobile: str, code: str) -> User:
    """Validate the code and return the (possibly new) user."""
    from apps.common import messages

    if settings.OTP_FAKE_MODE:
        if not hmac.compare_digest(code, settings.OTP_FAKE_CODE):
            raise OtpError(messages.OTP_INVALID)
        return _get_or_create_user(mobile)

    stored = cache.get(_key("code", mobile))
    attempts = cache.get(_key("attempts", mobile), 0)
    if not stored or attempts >= settings.OTP_MAX_VERIFY_ATTEMPTS:
        raise OtpError(messages.OTP_INVALID)
    if not hmac.compare_digest(stored, _digest(mobile, code)):
        cache.set(_key("attempts", mobile), attempts + 1, settings.OTP_TTL_SECONDS)
        raise OtpError(messages.OTP_INVALID)
    cache.delete_many([_key("code", mobile), _key("attempts", mobile)])
    return _get_or_create_user(mobile)


def _get_or_create_user(mobile: str) -> User:
    user, created = User.objects.get_or_create(mobile=mobile, defaults={"username": mobile})
    if created:
        user.set_unusable_password()
        user.save(update_fields=["password"])
    return user
