from django.core.validators import MaxValueValidator
from django.db import models

from apps.common.fields import WebPImageField
from apps.common.models import TimeStampedModel


class GatewayKind(models.TextChoices):
    ZARINPAL = "zarinpal", "زرین‌پال"
    ZIBAL = "zibal", "زیبال"
    DIGIPAY = "digipay", "دیجی‌پی (اعتباری و اقساطی)"
    SALAMPAY = "salampay", "سلام‌پی"
    FAKE = "fake", "درگاه آزمایشی"


class PaymentGateway(TimeStampedModel):
    """Configurable payment gateway; merchant id is write-only in the admin API."""

    kind = models.CharField(max_length=20, choices=GatewayKind.choices)
    title = models.CharField(max_length=100)
    merchant_id = models.CharField(max_length=255, blank=True)
    sandbox = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)
    is_default = models.BooleanField(default=False)
    icon = WebPImageField(upload_to="gateways/", blank=True)
    # Share of the goods price added to the order when the customer pays with this gateway (the gateway's commission).
    fee_percent = models.DecimalField(max_digits=5, decimal_places=2, default=0)
    # Texts shown to the customer at checkout; `details` holds one point per line, `fee_note` explains the commission.
    description = models.CharField(max_length=200, blank=True)
    details = models.TextField(blank=True)
    fee_note = models.TextField(blank=True)
    # Credit gateways: shown under product prices as "down payment + monthly installments"; 0 months hides it.
    installment_months = models.PositiveSmallIntegerField(default=0, db_default=0, validators=[MaxValueValidator(60)], help_text="Monthly installments after the down payment; 0 means this gateway sells no installments.")
    installment_down_percent = models.PositiveSmallIntegerField(default=0, db_default=0, validators=[MaxValueValidator(99)], help_text="Share of the total the customer pays when ordering.")
    # Only meaningful for the fake gateway: mobiles (comma or line separated) allowed to "pay" with it in production.
    test_mobiles = models.TextField(blank=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["is_default"], condition=models.Q(is_default=True), name="uniq_default_gateway")
        ]

    def __str__(self) -> str:
        return self.title


class PaymentStatus(models.TextChoices):
    PENDING = "pending", "در انتظار"
    PAID = "paid", "موفق"
    FAILED = "failed", "ناموفق"


class Payment(TimeStampedModel):
    """One payment attempt for an order."""

    order = models.ForeignKey("orders.Order", on_delete=models.PROTECT, related_name="payments")
    gateway = models.ForeignKey(PaymentGateway, on_delete=models.PROTECT, related_name="payments")
    amount = models.BigIntegerField()
    status = models.CharField(max_length=10, choices=PaymentStatus.choices, default=PaymentStatus.PENDING, db_index=True)
    authority = models.CharField(max_length=100, blank=True, db_index=True)
    ref_id = models.CharField(max_length=100, blank=True)
    card_pan = models.CharField(max_length=30, blank=True)
    purchase_type = models.PositiveSmallIntegerField(null=True, blank=True, help_text="Gateway-specific purchase type reported in the callback (DigiPay).")
    paid_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ("-created_at",)


class RefundStatus(models.TextChoices):
    PENDING = "pending", "در انتظار"
    SUCCESS = "success", "انجام‌شده"
    FAILED = "failed", "ناموفق"


class PaymentRefund(TimeStampedModel):
    """A refund sent back to the gateway for a paid payment (DigiPay settles it asynchronously)."""

    payment = models.ForeignKey(Payment, on_delete=models.PROTECT, related_name="refunds")
    provider_id = models.CharField(max_length=100, unique=True, help_text="Our unique id of this refund request; reused when asking for its status.")
    amount = models.BigIntegerField()
    status = models.CharField(max_length=10, choices=RefundStatus.choices, default=RefundStatus.PENDING, db_index=True)
    tracking_code = models.CharField(max_length=100, blank=True)
    failure_reason = models.CharField(max_length=200, blank=True)

    class Meta:
        ordering = ("-created_at",)
