"""Validates a channel value for its type and turns it into a safe outbound link."""
import re
from urllib.parse import urlparse

from django.core.exceptions import ValidationError
from django.core.validators import validate_email

from apps.contact.models import ChannelType, ValueType

HANDLE_RE = re.compile(r"^[A-Za-z0-9._\-]{2,64}$")
PHONE_RE = re.compile(r"^\+?[0-9][0-9\s\-]{2,19}$")
PERSIAN_DIGITS = str.maketrans("۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩", "01234567890123456789")
MESSAGE = "مقدار واردشده برای این نوع راه ارتباطی معتبر نیست."
SCHEMES = {"http", "https"}


def _digits(value: str) -> str:
    """Digits and a leading plus only."""
    return re.sub(r"[^\d+]", "", value.translate(PERSIAN_DIGITS))


def _international(value: str) -> str:
    """Iranian local numbers (09…) become 98…; 00-prefixed and +-prefixed numbers lose the prefix. Digits only."""
    number = _digits(value)
    if number.startswith("00"):
        number = number[2:]
    elif number.startswith("0"):
        number = f"98{number[1:]}"
    return number.lstrip("+")


def _is_web_url(value: str) -> bool:
    parsed = urlparse(value)
    return parsed.scheme in SCHEMES and bool(parsed.netloc) and " " not in value


def normalize_value(channel_type: ChannelType, value: str) -> str:
    """Return the cleaned value to store, or raise ValidationError."""
    value = value.strip()
    kind = channel_type.value_type
    if kind in {ValueType.PHONE, ValueType.NUMBER}:
        cleaned = value.translate(PERSIAN_DIGITS)
        if not PHONE_RE.match(cleaned):
            raise ValidationError(MESSAGE)
        return cleaned
    if kind == ValueType.EMAIL:
        try:
            validate_email(value)
        except ValidationError as error:
            raise ValidationError(MESSAGE) from error
        return value
    if kind == ValueType.URL or _is_web_url(value):
        if not _is_web_url(value):
            raise ValidationError(MESSAGE)
        return value
    handle = value.lstrip("@")
    if not HANDLE_RE.match(handle):
        raise ValidationError(MESSAGE)
    return handle


def build_href(channel_type: ChannelType, value: str) -> str:
    """Outbound link for a stored (already normalized) value; empty when the type has no link."""
    if channel_type.value_type in {ValueType.HANDLE, ValueType.URL} and _is_web_url(value):
        return value
    template = channel_type.link_template
    if not template:
        return ""
    return template.replace("{value}", value).replace("{digits}", _digits(value)).replace("{number}", _international(value))
