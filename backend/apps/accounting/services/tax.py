from decimal import ROUND_HALF_UP, Decimal

from apps.accounting.models import TaxSettings


def vat_included_in(gross: int, percent: Decimal) -> int:
    """The VAT part of a VAT-inclusive Toman amount: gross * p / (100 + p), rounded half up."""
    return int((Decimal(gross) * percent / (100 + percent)).quantize(Decimal(1), rounding=ROUND_HALF_UP))


def vat_of_sale(gross: int) -> int:
    """VAT contained in a sale of `gross` Toman; 0 while VAT is switched off."""
    settings = TaxSettings.load()
    return vat_included_in(gross, settings.vat_percent) if settings.vat_enabled and gross > 0 else 0
