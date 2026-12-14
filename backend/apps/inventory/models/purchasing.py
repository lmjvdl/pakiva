from django.conf import settings
from django.db import models

from apps.common.models import TimeStampedModel


class Supplier(TimeStampedModel):
    """A vendor goods are bought from."""

    name = models.CharField(max_length=150, unique=True)
    phone = models.CharField(max_length=20, blank=True)
    address = models.CharField(max_length=300, blank=True)
    note = models.CharField(max_length=300, blank=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ("name",)

    def __str__(self) -> str:
        return self.name


class ReceiptStatus(models.TextChoices):
    DRAFT = "draft", "پیش‌نویس"
    CONFIRMED = "confirmed", "تأییدشده"


class StockReceipt(TimeStampedModel):
    """Goods received from a supplier. Confirming it adds the stock and updates purchase costs."""

    number = models.CharField(max_length=20, unique=True)
    supplier = models.ForeignKey(Supplier, null=True, blank=True, on_delete=models.PROTECT, related_name="receipts")
    invoice_number = models.CharField(max_length=60, blank=True)
    note = models.CharField(max_length=300, blank=True)
    status = models.CharField(max_length=10, choices=ReceiptStatus.choices, default=ReceiptStatus.DRAFT, db_index=True)
    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL, related_name="+")
    confirmed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ("-created_at", "-id")

    def __str__(self) -> str:
        return self.number


class StockReceiptLine(models.Model):
    """One product (or color) on a receipt with the bought quantity and unit price."""

    receipt = models.ForeignKey(StockReceipt, on_delete=models.CASCADE, related_name="lines")
    product = models.ForeignKey("catalog.Product", on_delete=models.PROTECT, related_name="+")
    variant = models.ForeignKey("catalog.ProductVariant", null=True, blank=True, on_delete=models.PROTECT, related_name="+")
    quantity = models.PositiveIntegerField()
    unit_cost = models.BigIntegerField()
    serials = models.JSONField(default=list, blank=True, help_text="Serial/IMEI of each unit, for serial-tracked products.")

    class Meta:
        ordering = ("id",)
        constraints = [models.CheckConstraint(condition=models.Q(quantity__gt=0), name="receipt_line_quantity_positive")]
