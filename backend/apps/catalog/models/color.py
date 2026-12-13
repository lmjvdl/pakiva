from django.core.validators import RegexValidator
from django.db import models

HEX_VALIDATOR = RegexValidator(r"^#[0-9a-fA-F]{6}$", "کد رنگ باید به شکل #RRGGBB باشد.")


class Color(models.Model):
    """A named color from the shared palette that products can be offered in."""

    name = models.CharField(max_length=40, unique=True)
    hex_code = models.CharField(max_length=7, validators=[HEX_VALIDATOR])
    sort_order = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ("sort_order", "id")

    def __str__(self) -> str:
        return self.name


class ProductVariant(models.Model):
    """One purchasable color of a product with its own stock."""

    product = models.ForeignKey("catalog.Product", on_delete=models.CASCADE, related_name="variants")
    color = models.ForeignKey(Color, on_delete=models.PROTECT, related_name="variants")
    stock = models.PositiveIntegerField(default=0)
    price_delta = models.BigIntegerField(default=0, help_text="Toman added to (or, if negative, taken off) the product price for this color; 0 means the product price.")
    cost_delta = models.BigIntegerField(default=0, help_text="Toman added to (or, if negative, taken off) the product purchase price for this color. Admin-only.")
    sort_order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ("sort_order", "id")
        constraints = [models.UniqueConstraint(fields=["product", "color"], name="uniq_product_color")]
        indexes = [models.Index(fields=["product", "stock"], name="variant_product_stock_idx")]

    def __str__(self) -> str:
        return f"{self.product_id}:{self.color_id}"
