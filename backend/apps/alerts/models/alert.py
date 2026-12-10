from django.conf import settings
from django.db import models

from apps.common.models import TimeStampedModel


class AlertKind(models.TextChoices):
    BACK_IN_STOCK = "back_in_stock", "موجود شدن کالا"
    PRICE_DROP = "price_drop", "کاهش قیمت"


class ProductAlert(TimeStampedModel):
    """A customer's request to be texted once about a product. `notified_at` set means it already fired."""

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="product_alerts")
    product = models.ForeignKey("catalog.Product", on_delete=models.CASCADE, related_name="alerts")
    kind = models.CharField(max_length=20, choices=AlertKind.choices)
    baseline_price = models.BigIntegerField(default=0, help_text="Final price when requested; a price drop alert fires below it.")
    notified_at = models.DateTimeField(null=True, blank=True, db_index=True)

    class Meta:
        constraints = [models.UniqueConstraint(fields=["user", "product", "kind"], name="uniq_user_product_alert_kind")]
        indexes = [models.Index(fields=["product", "kind", "notified_at"], name="alert_product_kind_idx")]
