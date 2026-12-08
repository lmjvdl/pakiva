import re

from rest_framework import serializers

from apps.common import messages
from apps.utils.helper_functions import normalize_digits

_INVISIBLE = re.compile(r"[​‍‎‏‪-‮⁦-⁩﻿\x00-\x08\x0b\x0c\x0e-\x1f]")
_BLANK_RUNS = re.compile(r"\n{3,}")
_SPACE_RUNS = re.compile(r"[ \t]{2,}")
_LINK = re.compile(r"(https?://|www\.|[a-z0-9-]+\.(?:com|ir|net|org|info|co|me|app|shop)\b|t\.me/|wa\.me/|@[a-z0-9_]{4,})", re.IGNORECASE)


def clean_text(value: str) -> str:
    """Strip invisible/control characters, trim and collapse whitespace runs (keeps single line breaks)."""
    text = _INVISIBLE.sub("", value).replace("\r\n", "\n").replace("\r", "\n")
    text = _SPACE_RUNS.sub(" ", text)
    return _BLANK_RUNS.sub("\n\n", text).strip()


def contains_link(value: str) -> bool:
    """True when the text carries a URL, domain or messenger handle (spam vector)."""
    return bool(_LINK.search(normalize_digits(value)))


class PublicTextField(serializers.CharField):
    """User-written text shown publicly: cleaned and free of links."""

    def __init__(self, **kwargs) -> None:
        kwargs.setdefault("trim_whitespace", False)
        super().__init__(**kwargs)

    def to_internal_value(self, data) -> str:
        text = clean_text(super().to_internal_value(data))
        if contains_link(text):
            raise serializers.ValidationError(messages.TEXT_HAS_LINK)
        return text
