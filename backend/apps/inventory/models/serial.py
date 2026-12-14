from django.conf import settings
from django.db import models

from apps.common.models import TimeStampedModel


class UnitStatus(models.TextChoices):
    IN_STOCK = "in_stock", "در انبار"
    SOLD = "sold", "فروخته‌شده"
    DEFECTIVE = "defective", "معیوب"
    WRITTEN_OFF = "written_off", "خارج‌شده از انبار"


class StockUnit(TimeStampedModel):
    """One physical unit of a serial-tracked product (a phone with its IMEI): its own cost, sale and warranty."""

    product = models.ForeignKey("catalog.Product", on_delete=models.PROTECT, related_name="units")
    variant = models.ForeignKey("catalog.ProductVariant", null=True, blank=True, on_delete=models.SET_NULL, related_name="+")
    serial = models.CharField(max_length=32, unique=True)
    status = models.CharField(max_length=12, choices=UnitStatus.choices, default=UnitStatus.IN_STOCK, db_index=True)
    cost = models.BigIntegerField(help_text="Purchase cost of this very unit. Admin-only.")
    receipt = models.ForeignKey("inventory.StockReceipt", null=True, blank=True, on_delete=models.SET_NULL, related_name="units")
    sale = models.ForeignKey("inventory.InStoreSale", null=True, blank=True, on_delete=models.SET_NULL, related_name="units")
    order_item = models.ForeignKey("orders.OrderItem", null=True, blank=True, on_delete=models.SET_NULL, related_name="units")
    sold_at = models.DateTimeField(null=True, blank=True)
    sold_price = models.BigIntegerField(null=True, blank=True)
    warranty_ends_on = models.DateField(null=True, blank=True, db_index=True)
    buyer_name = models.CharField(max_length=150, blank=True)
    buyer_mobile = models.CharField(max_length=20, blank=True)
    note = models.CharField(max_length=300, blank=True)

    class Meta:
        ordering = ("-created_at", "-id")
        indexes = [models.Index(fields=["product", "status"], name="unit_product_status_idx")]

    def __str__(self) -> str:
        return self.serial


class StockUnitEvent(models.Model):
    """Append-only history of a unit (received, sold, defective, returned...)."""

    unit = models.ForeignKey(StockUnit, on_delete=models.CASCADE, related_name="events")
    kind = models.CharField(max_length=20)
    note = models.CharField(max_length=300, blank=True)
    actor = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL, related_name="+")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("id",)
