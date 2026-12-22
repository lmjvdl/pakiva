from django.db import models

from apps.common.models import TimeStampedModel


class ShippingProviderKind(models.TextChoices):
    FIXED = "fixed", "نرخ ثابت / وزنی"
    HTTP_JSON = "http_json", "وب‌سرویس (اداره پست و ...)"
    POSTEX = "postex", "پستکس (پست، چاپار، دکاپست و ...)"
    PICKUP = "pickup", "تحویل حضوری از فروشگاه"
    FREIGHT = "freight", "باربری (هماهنگی تلفنی، فقط کالاهای خاص)"


class PostexCollectionType(models.TextChoices):
    COURIER_DROP_OFF = "courier_drop_off", "تحویل حضوری به شرکت پستی"
    POSTEX_DROP_OFF = "postex_drop_off", "تحویل حضوری به پستکس"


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
    pay_on_delivery = models.BooleanField(default=False, help_text="Carrier fee is paid by the customer to the courier at delivery; no amount is charged online.")
    is_tipax = models.BooleanField(default=False, db_default=False, help_text="A Tipax method (regular or pay on delivery); the only online methods of products limited to Tipax.")
    description = models.TextField(blank=True, help_text="Explanation shown to the customer next to this method.")
    courier_code = models.CharField(max_length=30, blank=True, help_text="Postex courier, e.g. IR_POST.")
    service_type = models.CharField(max_length=30, blank=True, help_text="Postex service of the courier, e.g. EXPRESS.")
    collection_type = models.CharField(max_length=20, choices=PostexCollectionType.choices, default=PostexCollectionType.COURIER_DROP_OFF)
    box_type_id = models.PositiveIntegerField(null=True, blank=True, help_text="Postex box type id used for every parcel.")
    tracking_url_template = models.CharField(max_length=300, blank=True, help_text="Carrier tracking page; {code} is replaced by the tracking code.")
    origin_city_code = models.PositiveIntegerField(
        null=True, blank=True,
        help_text="Postex city id to ship from when the shop's own city is not served; empty = the shipping origin city.",
    )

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
    address_line = models.TextField(blank=True)
    sender_name = models.CharField(max_length=100, blank=True)
    sender_mobile = models.CharField(max_length=11, blank=True)

    @classmethod
    def load(cls) -> "ShippingOrigin":
        return cls.objects.first() or cls.objects.create()
