from django.db import models

from apps.common.models import TimeStampedModel


class AccountKind(models.TextChoices):
    ASSET = "asset", "دارایی"
    LIABILITY = "liability", "بدهی"
    EQUITY = "equity", "حقوق صاحبان سرمایه"
    REVENUE = "revenue", "درآمد"
    COST = "cost", "بهای تمام‌شده"
    EXPENSE = "expense", "هزینه"


class Nature(models.TextChoices):
    DEBIT = "debit", "بدهکار"
    CREDIT = "credit", "بستانکار"


class Account(TimeStampedModel):
    """A node of the chart of accounts. Only leaf accounts (postable) receive journal lines."""

    code = models.CharField(max_length=12, unique=True)
    name = models.CharField(max_length=150)
    parent = models.ForeignKey("self", null=True, blank=True, on_delete=models.PROTECT, related_name="children")
    kind = models.CharField(max_length=10, choices=AccountKind.choices)
    nature = models.CharField(max_length=6, choices=Nature.choices)
    is_postable = models.BooleanField(default=True)
    is_active = models.BooleanField(default=True)
    is_system = models.BooleanField(default=False, help_text="Referenced by posting rules; cannot be deleted.")

    class Meta:
        ordering = ("code",)

    def __str__(self) -> str:
        return f"{self.code} {self.name}"
