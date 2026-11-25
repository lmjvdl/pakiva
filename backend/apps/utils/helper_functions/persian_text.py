from apps.utils.helper_functions.digits import normalize_digits

_CHAR_MAP = str.maketrans({"ي": "ی", "ك": "ک", "ۀ": "ه", "ة": "ه", "‌": " "})


def normalize_persian(value: str) -> str:
    """Unify Arabic/Persian letter variants, digits and half-spaces for matching."""
    return normalize_digits(value).translate(_CHAR_MAP).strip()
