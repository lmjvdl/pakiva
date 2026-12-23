from django.conf import settings
from django.db import models

from apps.catalog.models.color import variant_label


class MovementKind(models.TextChoices):
    INITIAL = "initial", "موجودی اولیه"
    RECEIPT = "receipt", "ورود کالا"
    ORDER_RESERVE = "order_reserve", "رزرو برای سفارش"
    ORDER_RELEASE = "order_release", "آزادسازی سفارش"
    MANUAL_EDIT = "manual_edit", "ویرایش دستی موجودی"
    ADJUSTMENT = "adjustment", "تعدیل"
    IN_STORE_SALE = "in_store_sale", "فروش حضوری"
    IN_STORE_SALE_UNDO = "in_store_sale_undo", "برگشت فروش حضوری"
    DAMAGE = "damage", "ضایعات و خرابی"
    LOSS = "loss", "مفقودی"
    RETURN = "return", "مرجوعی مشتری"
    STOCKTAKE = "stocktake", "انبارگردانی"
    RECONCILIATION = "reconciliation", "اصلاح ناهمخوانی"
    RECLASSIFY = "reclassify", "جابه‌جایی بین تنوع‌ها"


INCREASE_ONLY_KINDS = frozenset({MovementKind.INITIAL, MovementKind.IN_STORE_SALE_UNDO, MovementKind.RECEIPT, MovementKind.ORDER_RELEASE, MovementKind.RETURN})
DECREASE_ONLY_KINDS = frozenset({MovementKind.ORDER_RESERVE, MovementKind.IN_STORE_SALE, MovementKind.DAMAGE, MovementKind.LOSS})


class StockMovement(models.Model):
    """One immutable change of a sellable unit's stock (a product, or one variant of it).

    Product.stock / ProductVariant.stock always equal the sum of `delta` over the unit's movements.
    Titles are snapshotted so history stays readable after a product or variant is deleted.
    """

    product = models.ForeignKey("catalog.Product", null=True, on_delete=models.SET_NULL, related_name="stock_movements")
    variant = models.ForeignKey("catalog.ProductVariant", null=True, blank=True, on_delete=models.SET_NULL, related_name="stock_movements")
    product_title = models.CharField(max_length=200)
    sku = models.CharField(max_length=60, blank=True, db_index=True)
    option_name = models.CharField(max_length=60, blank=True, default="", db_default="")
    color_name = models.CharField(max_length=40, blank=True)
    kind = models.CharField(max_length=20, choices=MovementKind.choices, db_index=True)
    delta = models.IntegerField()
    balance_after = models.PositiveIntegerField(help_text="Stock of the unit right after this movement.")
    unit_cost = models.BigIntegerField(null=True, blank=True, help_text="Purchase price per unit. Admin-only.")
    reference = models.CharField(max_length=40, blank=True, db_index=True, help_text="Order number, receipt number, ...")
    note = models.CharField(max_length=300, blank=True)
    actor = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL, related_name="+")
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ("-created_at", "-id")
        indexes = [models.Index(fields=["product", "variant", "created_at"], name="movement_unit_time_idx")]

    def save(self, *args, **kwargs) -> None:
        if self.pk is not None:
            raise ValueError("Stock movements are immutable.")
        super().save(*args, **kwargs)

    @property
    def variant_label(self) -> str:
        return variant_label(self.option_name, self.color_name)

    def __str__(self) -> str:
        return f"{self.kind} {self.delta:+d} {self.product_title}"
