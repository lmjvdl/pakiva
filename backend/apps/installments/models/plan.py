from decimal import Decimal

from django.db import models

from apps.common.models import TimeStampedModel


class ProfitMethod(models.TextChoices):
    FLAT = "flat", "سود ثابت روی اصل مبلغ"
    REDUCING = "reducing", "سود کاهنده (روی مانده)"


class InstallmentPlan(TimeStampedModel):
    """An installment offer the shop sells under: allowed terms, profit, late fee and early-settlement rules."""

    name = models.CharField(max_length=100, unique=True)
    method = models.CharField(max_length=10, choices=ProfitMethod.choices, default=ProfitMethod.FLAT)
    monthly_percent = models.DecimalField(max_digits=5, decimal_places=2, default=Decimal("0"), help_text="Profit percent per month.")
    min_months = models.PositiveSmallIntegerField(default=1)
    max_months = models.PositiveSmallIntegerField(default=12)
    min_down_percent = models.DecimalField(max_digits=5, decimal_places=2, default=Decimal("0"))
    rounding_unit = models.PositiveIntegerField(default=1000, help_text="Installments are rounded to a multiple of this many Toman.")
    grace_days = models.PositiveSmallIntegerField(default=0, help_text="Days after the due date before an installment counts as late.")
    late_monthly_percent = models.DecimalField(max_digits=5, decimal_places=2, default=Decimal("0"), help_text="Late fee percent per 30 days; 0 means none.")
    late_cap_percent = models.DecimalField(max_digits=5, decimal_places=2, default=Decimal("0"), help_text="Late fee never exceeds this percent of the late amount; 0 means no cap.")
    early_discount_percent = models.DecimalField(max_digits=5, decimal_places=2, default=Decimal("0"), help_text="Share of the unearned profit forgiven on early settlement.")
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ("name",)

    def __str__(self) -> str:
        return self.name
