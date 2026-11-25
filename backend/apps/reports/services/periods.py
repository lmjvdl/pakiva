"""Date-range parsing and bucketing (day / week / month / year) with Jalali calendar support."""
from dataclasses import dataclass
from datetime import date, timedelta
from typing import Iterator

import jdatetime
from django.conf import settings
from django.utils import timezone
from rest_framework import serializers

GRANULARITIES = ("day", "week", "month", "year")
JALALI_MONTHS = ["فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور", "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند"]


@dataclass(frozen=True)
class DateRange:
    start: date
    end: date

    @property
    def days(self) -> int:
        return (self.end - self.start).days + 1

    def previous(self) -> "DateRange":
        """The equally long period immediately before this one."""
        return DateRange(self.start - timedelta(days=self.days), self.start - timedelta(days=1))


def _jalali(value: str) -> date:
    try:
        year, month, day = (int(part) for part in value.split("-"))
        return jdatetime.date(year, month, day).togregorian()
    except (ValueError, TypeError):
        raise serializers.ValidationError("تاریخ شمسی نامعتبر است (قالب: ۱۴۰۳-۰۱-۱۵).") from None


class RangeSerializer(serializers.Serializer):
    """Query params: start/end (Gregorian ISO) or start_j/end_j (Jalali YYYY-MM-DD), plus granularity."""

    start = serializers.DateField(required=False)
    end = serializers.DateField(required=False)
    start_j = serializers.CharField(required=False)
    end_j = serializers.CharField(required=False)
    granularity = serializers.ChoiceField(choices=GRANULARITIES, default="day")

    def to_range(self) -> DateRange:
        data = self.validated_data
        today = timezone.localdate()
        start = _jalali(data["start_j"]) if "start_j" in data else data.get("start", today - timedelta(days=29))
        end = _jalali(data["end_j"]) if "end_j" in data else data.get("end", today)
        if end < start:
            raise serializers.ValidationError("تاریخ پایان نباید قبل از تاریخ شروع باشد.")
        if (end - start).days + 1 > settings.REPORT_MAX_RANGE_DAYS:
            raise serializers.ValidationError("بازه‌ی گزارش بیش از حد مجاز است.")
        return DateRange(start, end)


def bucket_start(day: date, granularity: str) -> date:
    """First Gregorian day of the bucket containing `day` (Jalali weeks start on Saturday)."""
    if granularity == "day":
        return day
    if granularity == "week":
        return day - timedelta(days=(day.weekday() - 5) % 7)
    jalali = jdatetime.date.fromgregorian(date=day)
    first = jdatetime.date(jalali.year, jalali.month if granularity == "month" else 1, 1)
    return first.togregorian()


def bucket_label(start: date, granularity: str) -> str:
    """Persian label for a bucket."""
    jalali = jdatetime.date.fromgregorian(date=start)
    if granularity == "day":
        return f"{jalali.year}/{jalali.month:02d}/{jalali.day:02d}"
    if granularity == "week":
        return f"هفته‌ی {jalali.year}/{jalali.month:02d}/{jalali.day:02d}"
    if granularity == "month":
        return f"{JALALI_MONTHS[jalali.month - 1]} {jalali.year}"
    return str(jalali.year)


def iter_bucket_starts(date_range: DateRange, granularity: str) -> Iterator[date]:
    """Every bucket start overlapping the range, in order."""
    seen: set[date] = set()
    day = date_range.start
    while day <= date_range.end:
        start = bucket_start(day, granularity)
        if start not in seen:
            seen.add(start)
            yield start
        day += timedelta(days=1)
