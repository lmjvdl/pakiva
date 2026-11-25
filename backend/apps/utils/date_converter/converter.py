from datetime import date, datetime

import jdatetime


def to_jalali_date(value: date | datetime) -> jdatetime.date:
    """Convert a Gregorian date or datetime to a Jalali date."""
    if isinstance(value, datetime):
        value = value.date()
    return jdatetime.date.fromgregorian(date=value)


def from_jalali(year: int, month: int, day: int) -> date:
    """Convert Jalali year/month/day to a Gregorian date."""
    return jdatetime.date(year, month, day).togregorian()


def format_jalali(value: date | datetime, fmt: str = "%Y/%m/%d") -> str:
    """Format a Gregorian value as a Jalali string."""
    return to_jalali_date(value).strftime(fmt)
