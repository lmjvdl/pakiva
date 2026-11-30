_CHAR_MAP = str.maketrans({"ي": "ی", "ك": "ک", "‌": " ", "‌": " "})


def normalize_name(value: str) -> str:
    """Normalize Arabic/Persian letter variants and spacing so legacy free-text names can be matched."""
    return " ".join(value.translate(_CHAR_MAP).split())
