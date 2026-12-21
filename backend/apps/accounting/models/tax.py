from decimal import Decimal

from django.db import models

from apps.common.models import TimeStampedModel


class TaxSettings(TimeStampedModel):
    """Singleton. When VAT is on, shop prices are treated as VAT-inclusive and the tax part is booked to the VAT payable account."""

    vat_enabled = models.BooleanField(default=False)
    vat_percent = models.DecimalField(max_digits=5, decimal_places=2, default=Decimal("10.00"))

    class Meta:
        verbose_name_plural = "tax settings"

    @classmethod
    def load(cls) -> "TaxSettings":
        return cls.objects.get_or_create(pk=1)[0]
