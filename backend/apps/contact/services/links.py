"""Turns a channel value (number, username or link) into a safe outbound link."""
import re
from urllib.parse import urlparse

from django.core.exceptions import ValidationError
from django.core.validators import validate_email

from apps.contact.models import ChannelKind

PHONE_KINDS = {ChannelKind.PHONE, ChannelKind.MOBILE, ChannelKind.FAX, ChannelKind.SMS}
# Messengers addressed by an international number (digits, optional leading +).
NUMBER_KINDS = {ChannelKind.WHATSAPP, ChannelKind.VIBER, ChannelKind.SIGNAL}
# Kinds with no public deep link: the id is only shown.
ID_ONLY_KINDS = {ChannelKind.WECHAT}

HANDLE_TEMPLATES: dict[str, str] = {
    ChannelKind.TELEGRAM: "https://t.me/{}",
    ChannelKind.INSTAGRAM: "https://instagram.com/{}",
    ChannelKind.EITAA: "https://eitaa.com/{}",
    ChannelKind.RUBIKA: "https://rubika.ir/{}",
    ChannelKind.BALE: "https://ble.ir/{}",
    ChannelKind.SOROUSH: "https://splus.ir/{}",
    ChannelKind.IGAP: "https://igap.net/{}",
    ChannelKind.GAP: "https://gap.im/{}",
    ChannelKind.APARAT: "https://www.aparat.com/{}",
    ChannelKind.LINKEDIN: "https://www.linkedin.com/in/{}",
    ChannelKind.X: "https://x.com/{}",
    ChannelKind.FACEBOOK: "https://facebook.com/{}",
    ChannelKind.YOUTUBE: "https://youtube.com/@{}",
    ChannelKind.TIKTOK: "https://www.tiktok.com/@{}",
    ChannelKind.SNAPCHAT: "https://www.snapchat.com/add/{}",
    ChannelKind.PINTEREST: "https://pinterest.com/{}",
    ChannelKind.THREADS: "https://www.threads.net/@{}",
    ChannelKind.REDDIT: "https://www.reddit.com/user/{}",
    ChannelKind.GITHUB: "https://github.com/{}",
    ChannelKind.SKYPE: "skype:{}?chat",
    ChannelKind.DISCORD: "https://discord.gg/{}",
    ChannelKind.LINE: "https://line.me/ti/p/~{}",
}

HANDLE_RE = re.compile(r"^[A-Za-z0-9._\-]{2,64}$")
PHONE_RE = re.compile(r"^\+?[0-9][0-9\s\-]{2,19}$")
PERSIAN_DIGITS = str.maketrans("۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩", "01234567890123456789")
MESSAGE = "مقدار واردشده برای این نوع راه ارتباطی معتبر نیست."


def _digits(value: str) -> str:
    return re.sub(r"[^\d+]", "", value.translate(PERSIAN_DIGITS))


def _international(value: str) -> str:
    """Iranian local numbers (09…) become +98…; numbers already in +/00 form are kept."""
    number = _digits(value)
    if number.startswith("00"):
        number = f"+{number[2:]}"
    elif number.startswith("0"):
        number = f"+98{number[1:]}"
    return number


def _is_web_url(value: str) -> bool:
    parsed = urlparse(value)
    return parsed.scheme in {"http", "https"} and bool(parsed.netloc) and " " not in value


def normalize_value(kind: str, value: str) -> str:
    """Return the cleaned value to store, or raise ValidationError."""
    value = value.strip()
    if kind in PHONE_KINDS or kind in NUMBER_KINDS:
        cleaned = value.translate(PERSIAN_DIGITS)
        if not PHONE_RE.match(cleaned):
            raise ValidationError(MESSAGE)
        return cleaned
    if kind == ChannelKind.EMAIL:
        try:
            validate_email(value)
        except ValidationError as error:
            raise ValidationError(MESSAGE) from error
        return value
    if kind == ChannelKind.WEBSITE or _is_web_url(value):
        if not _is_web_url(value):
            raise ValidationError(MESSAGE)
        return value
    handle = value.lstrip("@")
    if not HANDLE_RE.match(handle):
        raise ValidationError(MESSAGE)
    return handle


def build_href(kind: str, value: str) -> str:
    """Outbound link for a stored (already normalized) value; empty when the kind has no link."""
    if kind == ChannelKind.EMAIL:
        return f"mailto:{value}"
    if kind in PHONE_KINDS:
        return f"{'sms' if kind == ChannelKind.SMS else 'tel'}:{_digits(value)}"
    if kind in NUMBER_KINDS:
        number = _international(value)
        if kind == ChannelKind.WHATSAPP:
            return f"https://wa.me/{number.lstrip('+')}"
        if kind == ChannelKind.VIBER:
            return f"viber://chat?number={number.replace('+', '%2B')}"
        return f"https://signal.me/#p/{number}"
    if _is_web_url(value):
        return value
    if kind in ID_ONLY_KINDS:
        return ""
    template = HANDLE_TEMPLATES.get(kind)
    return template.format(value) if template else ""
