from django.conf import settings
from django.db import models

from apps.common.models import TimeStampedModel


class VoucherKind(models.TextChoices):
    RECEIPT = "receipt", "دریافت"
    PAYMENT = "payment", "پرداخت"
    TRANSFER = "transfer", "انتقال"
    POS_SETTLEMENT = "pos_settlement", "تسویه کارتخوان"
    GATEWAY_SETTLEMENT = "gateway_settlement", "تسویه درگاه اینترنتی"


class Voucher(TimeStampedModel):
    """A money movement document. It owns exactly one journal entry; it is never edited, only reversed."""

    kind = models.CharField(max_length=20, choices=VoucherKind.choices, db_index=True)
    date = models.DateField(db_index=True)
    amount = models.BigIntegerField()
    account = models.ForeignKey("accounting.Account", on_delete=models.PROTECT, related_name="+", help_text="The cash/bank/POS account money moves through.")
    counter_account = models.ForeignKey("accounting.Account", on_delete=models.PROTECT, related_name="+")
    party = models.ForeignKey("accounting.Party", null=True, blank=True, on_delete=models.PROTECT, related_name="vouchers")
    fee = models.BigIntegerField(default=0, help_text="POS settlement fee, included in `amount`.")
    reference = models.CharField(max_length=60, blank=True)
    description = models.CharField(max_length=300, blank=True)
    entry = models.OneToOneField("accounting.JournalEntry", on_delete=models.PROTECT, related_name="+")
    reversal_entry = models.OneToOneField("accounting.JournalEntry", null=True, blank=True, on_delete=models.PROTECT, related_name="+")
    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL, related_name="+")

    class Meta:
        ordering = ("-date", "-id")
        constraints = [models.CheckConstraint(condition=models.Q(amount__gt=0), name="voucher_amount_positive")]
