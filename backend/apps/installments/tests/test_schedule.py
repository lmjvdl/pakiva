import random
from datetime import date
from decimal import Decimal

import pytest
from apps.installments.services.schedule import FLAT, REDUCING, add_jalali_months, build_schedule, flat_profit, late_fee, round_to_unit

START = date(2026, 5, 1)


def test_round_to_unit_half_up():
    assert round_to_unit(Decimal("1499"), 1000) == 1000
    assert round_to_unit(Decimal("1500"), 1000) == 2000
    assert round_to_unit(Decimal("7"), 1) == 7


def test_flat_profit_is_percent_per_month_of_principal():
    assert flat_profit(10_000_000, 12, Decimal("2")) == 2_400_000
    assert flat_profit(1_000_001, 3, Decimal("1.5")) == 45_000  # 45000.045 -> 45000


def test_flat_schedule_known_numbers():
    rows = build_schedule(principal=12_000_000, months=12, method=FLAT, monthly_percent=Decimal("2"), first_due=START, rounding_unit=1000)
    assert sum(r.amount for r in rows) == 12_000_000 + 2_880_000
    assert [r.amount for r in rows[:11]] == [1_240_000] * 11 and rows[-1].amount == 1_240_000
    assert sum(r.profit_part for r in rows) == 2_880_000 and sum(r.principal_part for r in rows) == 12_000_000


def test_last_installment_absorbs_rounding():
    rows = build_schedule(principal=1_000_000, months=3, method=FLAT, monthly_percent=Decimal("0"), first_due=START, rounding_unit=1000)
    assert [r.amount for r in rows] == [333_000, 333_000, 334_000]


def test_zero_rate_reducing_equals_flat_zero():
    a = build_schedule(principal=900_000, months=4, method=REDUCING, monthly_percent=Decimal("0"), first_due=START, rounding_unit=1000)
    assert sum(r.amount for r in a) == 900_000 and all(r.profit_part == 0 for r in a)


def test_reducing_schedule_interest_declines():
    rows = build_schedule(principal=10_000_000, months=6, method=REDUCING, monthly_percent=Decimal("2"), first_due=START, rounding_unit=1000)
    interests = [r.profit_part for r in rows]
    assert interests == sorted(interests, reverse=True)
    assert interests[0] == 200_000  # 2% of the full principal
    assert sum(r.principal_part for r in rows) == 10_000_000


def test_due_dates_follow_jalali_months_and_clamp():
    # 1405/06/31 (end of Shahrivar) -> Mehr has 30 days
    from apps.utils.date_converter.converter import from_jalali, to_jalali_date

    start = from_jalali(1405, 6, 31)
    nxt = to_jalali_date(add_jalali_months(start, 1))
    assert (nxt.year, nxt.month, nxt.day) == (1405, 7, 30)
    assert to_jalali_date(add_jalali_months(start, 7)).month == 1  # wraps into the next year
    leap_end = to_jalali_date(add_jalali_months(from_jalali(1403, 11, 30), 1))
    assert (leap_end.month, leap_end.day) == (12, 30)  # 1403 is a leap year: Esfand has 30 days


def test_invalid_inputs_rejected():
    with pytest.raises(ValueError):
        build_schedule(principal=0, months=3, method=FLAT, monthly_percent=Decimal("1"), first_due=START)
    with pytest.raises(ValueError):
        build_schedule(principal=1, months=0, method=FLAT, monthly_percent=Decimal("1"), first_due=START)


def test_late_fee_pro_rata_and_cap():
    assert late_fee(1_000_000, 30, Decimal("3"), Decimal("0")) == 30_000
    assert late_fee(1_000_000, 15, Decimal("3"), Decimal("0")) == 15_000
    assert late_fee(1_000_000, 300, Decimal("3"), Decimal("20")) == 200_000  # capped at 20%
    assert late_fee(1_000_000, 0, Decimal("3"), Decimal("20")) == 0
    assert late_fee(1_000_000, 10, Decimal("0"), Decimal("20")) == 0


def test_schedule_always_adds_up():
    """Randomised (seeded, so reproducible) check of the invariants over many principals, terms, rates and roundings."""
    rng = random.Random(1405)
    for _ in range(400):
        principal = rng.randint(1_000, 5_000_000_000)
        months = rng.randint(1, 60)
        percent = Decimal(rng.randint(0, 800)) / 100
        method = rng.choice([FLAT, REDUCING])
        unit = rng.choice([1, 100, 1000, 10_000])
        rows = build_schedule(principal=principal, months=months, method=method, monthly_percent=percent, first_due=START, rounding_unit=unit)
        context = (principal, months, percent, method, unit)
        assert len(rows) == months, context
        assert sum(r.principal_part for r in rows) == principal, context
        assert sum(r.amount for r in rows) == principal + sum(r.profit_part for r in rows), context
        assert all(r.amount > 0 and r.profit_part >= 0 and r.principal_part >= 0 for r in rows), context
        assert [r.number for r in rows] == list(range(1, months + 1))
        assert [r.due_date for r in rows] == sorted(r.due_date for r in rows)
