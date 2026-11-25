from datetime import date

from apps.utils.date_converter import format_jalali, from_jalali
from apps.utils.helper_functions import normalize_digits


def test_jalali_roundtrip() -> None:
    assert format_jalali(date(2024, 3, 20)) == "1403/01/01"
    assert from_jalali(1403, 1, 1) == date(2024, 3, 20)


def test_normalize_digits() -> None:
    assert normalize_digits("۰۹۱۲٣") == "09123"
