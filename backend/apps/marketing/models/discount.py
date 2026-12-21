from django.conf import settings
from django.db import models
from django.db.models import Q

from apps.common.models import TimeStampedModel


class DiscountKind(models.TextChoices):
    PERCENT = "percent", "درصدی"
    FIXED = "fixed", "مبلغ ثابت"


class DiscountCode(TimeStampedModel):
    """A code that lowers an order's items total. Amounts are integer Toman."""

    code = models.CharField(max_length=30, unique=True)
    title = models.CharField(max_length=100, blank=True)
    kind = models.CharField(max_length=10, choices=DiscountKind.choices)
    value = models.PositiveBigIntegerField(help_text="Percent (1-100) or Toman, depending on kind.")
    max_discount = models.PositiveBigIntegerField(default=0, help_text="Cap for percent codes; 0 means no cap.")
    min_order_amount = models.PositiveBigIntegerField(default=0)
    usage_limit = models.PositiveIntegerField(default=0, help_text="Total uses allowed; 0 means unlimited.")
    used_count = models.PositiveIntegerField(default=0)
    per_user_limit = models.PositiveSmallIntegerField(default=1, help_text="Uses per customer; 0 means unlimited.")
    starts_at = models.DateTimeField(null=True, blank=True)
    expires_at = models.DateTimeField(null=True, blank=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        constraints = [
            models.CheckConstraint(condition=~Q(kind="percent") | Q(value__gte=1, value__lte=100), name="percent_code_in_range"),
        ]


class DiscountRedemption(models.Model):
    """One use of a code, kept for per-customer limits and reporting."""

    code = models.ForeignKey(DiscountCode, on_delete=models.CASCADE, related_name="redemptions")
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="discount_redemptions")
    order_number = models.CharField(max_length=20, blank=True)
    amount = models.BigIntegerField()
    created_at = models.DateTimeField(auto_now_add=True)
