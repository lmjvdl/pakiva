_PERSIAN = "۰۱۲۳۴۵۶۷۸۹"
_ARABIC = "٠١٢٣٤٥٦٧٨٩"
_TABLE = {ord(c): str(i) for i, c in enumerate(_PERSIAN)} | {ord(c): str(i) for i, c in enumerate(_ARABIC)}


def normalize_digits(value: str) -> str:
    """Convert Persian and Arabic-Indic digits to ASCII digits."""
    return value.translate(_TABLE)


def persian_digits(value: str) -> str:
    """Convert ASCII digits to Persian digits."""
    return value.translate({ord(str(i)): c for i, c in enumerate(_PERSIAN)})
