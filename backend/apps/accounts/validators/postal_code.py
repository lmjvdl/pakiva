import re

from django.core.exceptions import ValidationError


def validate_postal_code(value: str) -> None:
    """Iranian postal codes are exactly 10 digits."""
    if not re.fullmatch(r"\d{10}", value):
        raise ValidationError("کد پستی باید ۱۰ رقم باشد.")
