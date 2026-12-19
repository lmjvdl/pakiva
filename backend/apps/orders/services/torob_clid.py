import re

_PATTERN = re.compile(r"^[A-Za-z0-9_-]{1,64}$")


def clean_torob_clid(raw: str) -> str:
    """The Torob click id when it has a safe shape, otherwise an empty string."""
    value = raw.strip()
    return value if _PATTERN.fullmatch(value) else ""
