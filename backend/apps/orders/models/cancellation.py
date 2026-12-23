from django.db import models

from apps.common.models import TimeStampedModel


class CancellationRefundStatus(models.TextChoices):
    PENDING = "pending", "در انتظار بازپرداخت"
    REFUNDED = "refunded", "بازپرداخت شد"


class OrderCancellation(TimeStampedModel):
    """A paid order that was cancelled before shipping, and the money that goes back to its customer."""

    order = models.OneToOneField("orders.Order", on_delete=models.PROTECT, related_name="cancellation")
    by_customer = models.BooleanField(default=False)
    reason = models.CharField(max_length=500, blank=True)
    refund_amount = models.BigIntegerField()
    refund_iban = models.CharField(max_length=26, blank=True, help_text="Where the refund is sent (IBAN). Visible only to the owner and staff.")
    refund_holder = models.CharField(max_length=100, blank=True)
    refund_status = models.CharField(max_length=10, choices=CancellationRefundStatus.choices, default=CancellationRefundStatus.PENDING, db_index=True)
    refund_reference = models.CharField(max_length=100, blank=True)
    refunded_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ("-created_at",)
