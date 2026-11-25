import re

from django.core.exceptions import ValidationError

_MOBILE_RE = re.compile(r"^09\d{9}$")


def validate_iranian_mobile(value: str) -> None:
    """Accept Iranian mobile numbers like 09123456789."""
    if not _MOBILE_RE.match(value):
        raise ValidationError("شماره موبایل نامعتبر است.")
