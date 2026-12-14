from datetime import date, timedelta

from django.db import transaction

from apps.accounting import messages
from apps.accounting.models import FiscalYear
from apps.common.exceptions import DomainError
from apps.utils.date_converter.converter import from_jalali


def year_bounds(jalali_year: int) -> tuple[date, date]:
    """First and last Gregorian day of a Jalali year (Farvardin 1 to the last day of Esfand)."""
    return from_jalali(jalali_year, 1, 1), from_jalali(jalali_year + 1, 1, 1) - timedelta(days=1)


@transaction.atomic
def create_fiscal_year(jalali_year: int) -> FiscalYear:
    if FiscalYear.objects.filter(year=jalali_year).exists():
        raise DomainError(messages.YEAR_EXISTS)
    start, end = year_bounds(jalali_year)
    return FiscalYear.objects.create(year=jalali_year, start_date=start, end_date=end)


@transaction.atomic
def set_lock_date(fiscal_year: FiscalYear, locked_until: date | None) -> FiscalYear:
    """Forbid any entry dated on or before `locked_until` (None unlocks the year)."""
    if locked_until is not None and not fiscal_year.start_date <= locked_until <= fiscal_year.end_date:
        raise DomainError(messages.YEAR_LOCK_BEFORE_START)
    fiscal_year.locked_until = locked_until
    fiscal_year.save(update_fields=["locked_until", "updated_at"])
    return fiscal_year
