from django.conf import settings
from django.db import models
from django.db.models import Q

from apps.common.models import TimeStampedModel


class Cart(TimeStampedModel):
    """A logged-in user's persistent cart."""

    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="cart")


class CartItem(TimeStampedModel):
    """One product line in a cart; products sold in variants also carry the chosen variant."""

    cart = models.ForeignKey(Cart, on_delete=models.CASCADE, related_name="items")
    product = models.ForeignKey("catalog.Product", on_delete=models.CASCADE, related_name="+")
    variant = models.ForeignKey("catalog.ProductVariant", null=True, blank=True, on_delete=models.CASCADE, related_name="+")
    quantity = models.PositiveIntegerField()

    class Meta:
        ordering = ("id",)
        constraints = [
            models.UniqueConstraint(fields=["cart", "product", "variant"], condition=Q(variant__isnull=False), name="uniq_cart_product_variant"),
            models.UniqueConstraint(fields=["cart", "product"], condition=Q(variant__isnull=True), name="uniq_cart_product_plain"),
        ]
