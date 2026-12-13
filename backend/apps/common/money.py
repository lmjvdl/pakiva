RIALS_PER_TOMAN = 10


def toman_to_rial(toman: int) -> int:
    """Convert a stored Toman amount to Rial for an external API that only speaks Rial."""
    return toman * RIALS_PER_TOMAN


def rial_to_toman(rial: int) -> int:
    """Convert an amount received from an external API in Rial to the stored Toman unit."""
    return round(rial / RIALS_PER_TOMAN)
