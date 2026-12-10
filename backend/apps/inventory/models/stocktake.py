from django.conf import settings
from django.db import models

from apps.common.models import TimeStampedModel


class StocktakeStatus(models.TextChoices):
    OPEN = "open", "در حال شمارش"
    APPLIED = "applied", "اعمال‌شده"
    CANCELLED = "cancelled", "لغوشده"


class Stocktake(TimeStampedModel):
    """A physical count session. `expected` is frozen at creation; applying books the differences."""

    number = models.CharField(max_length=20, unique=True)
    title = models.CharField(max_length=150, blank=True)
    note = models.CharField(max_length=300, blank=True)
    status = models.CharField(max_length=10, choices=StocktakeStatus.choices, default=StocktakeStatus.OPEN, db_index=True)
    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL, related_name="+")
    applied_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ("-created_at", "-id")

    def __str__(self) -> str:
        return self.number


class StocktakeLine(models.Model):
    """One countable unit in a stocktake; `counted` stays empty until someone counts it."""

    stocktake = models.ForeignKey(Stocktake, on_delete=models.CASCADE, related_name="lines")
    product = models.ForeignKey("catalog.Product", null=True, on_delete=models.SET_NULL, related_name="+")
    variant = models.ForeignKey("catalog.ProductVariant", null=True, blank=True, on_delete=models.SET_NULL, related_name="+")
    product_title = models.CharField(max_length=200)
    sku = models.CharField(max_length=60, blank=True)
    color_name = models.CharField(max_length=40, blank=True)
    expected = models.PositiveIntegerField()
    counted = models.PositiveIntegerField(null=True, blank=True)

    class Meta:
        ordering = ("product_title", "color_name", "id")
