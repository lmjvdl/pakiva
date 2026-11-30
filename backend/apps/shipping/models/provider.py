from django.db import models

from apps.common.models import TimeStampedModel


class ShippingProviderKind(models.TextChoices):
    FIXED = "fixed", "نرخ ثابت / وزنی"
    HTTP_JSON = "http_json", "وب‌سرویس (اداره پست و ...)"


class ShippingProvider(TimeStampedModel):
    """Configurable shipping-cost source (flat/weight table or an external JSON API)."""

    kind = models.CharField(max_length=20, choices=ShippingProviderKind.choices)
    title = models.CharField(max_length=100)
    is_active = models.BooleanField(default=True)
    is_default = models.BooleanField(default=False)
    base_cost = models.BigIntegerField(default=0)
    per_kg_cost = models.BigIntegerField(default=0)
    free_over = models.BigIntegerField(default=0, help_text="Free shipping above this items total (0 disables).")
    endpoint = models.URLField(blank=True)
    token = models.CharField(max_length=255, blank=True)
    username = models.CharField(max_length=100, blank=True)
    password = models.CharField(max_length=255, blank=True)
    fallback_cost = models.BigIntegerField(default=0, help_text="Used when the external API fails (0 = block checkout).")

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["is_default"], condition=models.Q(is_default=True), name="uniq_default_shipping_provider")
        ]

    def __str__(self) -> str:
        return self.title


class ShippingOrigin(models.Model):
    """Singleton: where parcels are sent from."""

    province = models.ForeignKey("geo.Province", null=True, blank=True, on_delete=models.SET_NULL, related_name="+")
    city = models.ForeignKey("geo.City", null=True, blank=True, on_delete=models.SET_NULL, related_name="+")
    postal_code = models.CharField(max_length=10, blank=True)

    @classmethod
    def load(cls) -> "ShippingOrigin":
        return cls.objects.first() or cls.objects.create()
