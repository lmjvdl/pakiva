from decimal import ROUND_HALF_UP, Decimal

RIALS_PER_TOMAN = 10


def toman_to_rial(toman: int) -> int:
    """Convert a stored Toman amount to Rial for an external API that only speaks Rial."""
    return toman * RIALS_PER_TOMAN


def rial_to_toman(rial: int) -> int:
    """Convert an amount received from an external API in Rial to the stored Toman unit."""
    return round(rial / RIALS_PER_TOMAN)


def percent_of(amount: int, percent: Decimal) -> int:
    """`percent` % of a Toman amount, rounded half up to a whole Toman (never a float)."""
    return int((Decimal(amount) * percent / 100).quantize(Decimal(1), rounding=ROUND_HALF_UP))
