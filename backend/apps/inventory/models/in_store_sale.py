from django.conf import settings
from django.db import models

from apps.catalog.models.color import variant_label


class InStoreSale(models.Model):
    """One over-the-counter sale, with the price and cost frozen at the time so profit reports stay correct.

    Mirrors the snapshot fields of an order line, so reports can treat both the same way.
    A mistaken sale is voided (never deleted): its stock is returned and it drops out of the reports.
    """

    product = models.ForeignKey("catalog.Product", null=True, on_delete=models.SET_NULL, related_name="in_store_sales")
    variant = models.ForeignKey("catalog.ProductVariant", null=True, blank=True, on_delete=models.SET_NULL, related_name="+")
    title = models.CharField(max_length=200)
    sku = models.CharField(max_length=60)
    option_name = models.CharField(max_length=60, blank=True, default="", db_default="")
    color_name = models.CharField(max_length=40, blank=True)
    brand_name = models.CharField(max_length=100)
    owner_name = models.CharField(max_length=100, blank=True)
    quantity = models.PositiveIntegerField()
    original_price = models.BigIntegerField()
    discount_percent = models.PositiveSmallIntegerField(default=0)
    unit_price = models.BigIntegerField()
    cost_price = models.BigIntegerField(default=0)
    sold_at = models.DateTimeField(auto_now_add=True, db_index=True)
    actor = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL, related_name="+")
    movement = models.OneToOneField("inventory.StockMovement", null=True, on_delete=models.SET_NULL, related_name="+")
    undo_movement = models.OneToOneField("inventory.StockMovement", null=True, blank=True, on_delete=models.SET_NULL, related_name="+")
    voided_at = models.DateTimeField(null=True, blank=True, db_index=True)
    payment_account = models.ForeignKey("accounting.Account", null=True, blank=True, on_delete=models.PROTECT, related_name="+", help_text="Cash/bank/POS account the customer paid into.")

    class Meta:
        ordering = ("-sold_at", "-id")
        constraints = [models.CheckConstraint(condition=models.Q(quantity__gt=0), name="in_store_sale_quantity_positive")]

    @property
    def variant_label(self) -> str:
        return variant_label(self.option_name, self.color_name)

    def __str__(self) -> str:
        return f"{self.title} x{self.quantity}"
