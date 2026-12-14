"""Pure installment arithmetic (no database): every figure is an integer Toman and every schedule adds up exactly."""
from dataclasses import dataclass
from datetime import date
from decimal import ROUND_HALF_UP, Decimal

import jdatetime

FLAT = "flat"
REDUCING = "reducing"

_ONE = Decimal(1)


@dataclass(frozen=True)
class Row:
    number: int
    due_date: date
    amount: int
    principal_part: int
    profit_part: int


def _round_half_up(value: Decimal) -> int:
    return int(value.quantize(_ONE, rounding=ROUND_HALF_UP))


def round_to_unit(value: Decimal, unit: int) -> int:
    """`value` rounded half up to a multiple of `unit` (unit 1 rounds to a whole Toman)."""
    return _round_half_up(value / unit) * unit


def add_jalali_months(start: date, months: int) -> date:
    """The same Jalali day `months` later; a day past the month's end (31 in a 30-day month) clamps to its last day."""
    j = jdatetime.date.fromgregorian(date=start)
    index = j.month - 1 + months
    year, month = j.year + index // 12, index % 12 + 1
    last_day = 31 if month <= 6 else 30 if month <= 11 else (30 if jdatetime.date(year, 1, 1).isleap() else 29)
    return jdatetime.date(year, month, min(j.day, last_day)).togregorian()


def flat_profit(principal: int, months: int, monthly_percent: Decimal) -> int:
    """Flat profit: `monthly_percent` of the principal for every month of the contract."""
    return _round_half_up(Decimal(principal) * monthly_percent / 100 * months)


def _amounts_flat(principal: int, months: int, monthly_percent: Decimal, unit: int) -> list[tuple[int, int]]:
    profit_total = flat_profit(principal, months, monthly_percent)
    total = principal + profit_total
    base = round_to_unit(Decimal(total) / months, unit)
    amounts = [base] * (months - 1)
    amounts.append(total - sum(amounts))  # the last installment absorbs the rounding remainder
    parts, profit_left = [], profit_total
    for index, amount in enumerate(amounts):
        profit = profit_left if index == months - 1 else min(profit_left, _round_half_up(Decimal(profit_total) * amount / total))
        parts.append((amount, profit))
        profit_left -= profit
    return parts


def _amounts_reducing(principal: int, months: int, monthly_percent: Decimal, unit: int) -> list[tuple[int, int]]:
    rate = monthly_percent / 100
    if rate == 0:
        return _amounts_flat(principal, months, monthly_percent, unit)
    payment = Decimal(principal) * rate / (1 - (1 + rate) ** -months)
    base = round_to_unit(payment, unit)
    balance, parts = principal, []
    for index in range(months):
        interest = _round_half_up(Decimal(balance) * rate)
        if index == months - 1:
            amount = balance + interest  # settle exactly
        else:
            amount = max(base, interest + 1) if balance > 0 else 0
            amount = min(amount, balance + interest)
        parts.append((amount, interest))
        balance -= amount - interest
    return parts


def build_schedule(
    *, principal: int, months: int, method: str, monthly_percent: Decimal, first_due: date, rounding_unit: int = 1,
) -> list[Row]:
    """The installments of a contract. Invariants: amounts sum to principal + profit, principal parts sum to the principal."""
    if principal <= 0 or months <= 0 or rounding_unit <= 0:
        raise ValueError("principal, months and rounding unit must be positive")
    build = _amounts_reducing if method == REDUCING else _amounts_flat
    return [
        Row(number=index + 1, due_date=add_jalali_months(first_due, index), amount=amount, principal_part=amount - profit, profit_part=profit)
        for index, (amount, profit) in enumerate(build(principal, months, monthly_percent, rounding_unit))
    ]


def late_fee(amount_due: int, days_late: int, monthly_percent: Decimal, cap_percent: Decimal) -> int:
    """Late fee on an overdue amount: `monthly_percent` per 30 days pro rata, never above `cap_percent` of the amount."""
    if days_late <= 0 or amount_due <= 0 or monthly_percent <= 0:
        return 0
    fee = Decimal(amount_due) * monthly_percent / 100 * days_late / 30
    if cap_percent > 0:
        fee = min(fee, Decimal(amount_due) * cap_percent / 100)
    return _round_half_up(fee)
