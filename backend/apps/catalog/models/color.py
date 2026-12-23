from django.core.validators import RegexValidator
from django.db import models
from django.db.models import Q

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


def variant_label(option_name: str, color_name: str) -> str:
    """How one sellable unit is named everywhere: its variety, its color, or both ("Size 24 · Red")."""
    return " · ".join(part for part in (option_name, color_name) if part)


class ProductVariant(models.Model):
    """One purchasable unit of a product with its own stock: a color, a variety (`option_name`), or a color of a variety."""

    product = models.ForeignKey("catalog.Product", on_delete=models.CASCADE, related_name="variants")
    option_name = models.CharField(max_length=60, blank=True, default="", db_default="", help_text="Variety of the product, e.g. the size of a pot; empty when only colors differ.")
    color = models.ForeignKey(Color, null=True, blank=True, on_delete=models.PROTECT, related_name="variants")
    stock = models.PositiveIntegerField(default=0)
    price_delta = models.BigIntegerField(default=0, help_text="Toman added to (or, if negative, taken off) the product price for this variant; 0 means the product price.")
    cost_delta = models.BigIntegerField(default=0, help_text="Toman added to (or, if negative, taken off) the product purchase price for this variant. Admin-only.")
    sort_order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ("sort_order", "id")
        constraints = [
            models.UniqueConstraint(fields=["product", "option_name", "color"], condition=Q(color__isnull=False), name="uniq_product_option_color"),
            models.UniqueConstraint(fields=["product", "option_name"], condition=Q(color__isnull=True), name="uniq_product_option_plain"),
            models.CheckConstraint(condition=Q(color__isnull=False) | ~Q(option_name=""), name="variant_has_option_or_color"),
        ]
        indexes = [models.Index(fields=["product", "stock"], name="variant_product_stock_idx")]

    def __str__(self) -> str:
        return f"{self.product_id}:{self.label}"

    @property
    def color_name(self) -> str:
        return self.color.name if self.color else ""

    @property
    def color_hex(self) -> str:
        return self.color.hex_code if self.color else ""

    @property
    def label(self) -> str:
        return variant_label(self.option_name, self.color_name)
