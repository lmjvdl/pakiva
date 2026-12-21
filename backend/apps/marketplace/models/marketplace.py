import secrets

from django.db import models

from apps.common.models import TimeStampedModel


class MarketplaceKind(models.TextChoices):
    TOROB = "torob", "ترب"
    SNAPP = "snapp", "اسنپ"
    BASALAM = "basalam", "باسلام"
    EMALLS = "emalls", "ایمالز"
    GOOGLE = "google", "گوگل مرچنت"
    GENERIC = "generic", "عمومی"


class FeedFormat(models.TextChoices):
    JSON = "json", "JSON"
    XML = "xml", "XML (RSS 2.0 / Google Merchant)"
    CSV = "csv", "CSV"


class PriceUnit(models.TextChoices):
    RIAL = "rial", "ریال"
    TOMAN = "toman", "تومان"


def generate_token() -> str:
    return secrets.token_urlsafe(32)


class Marketplace(TimeStampedModel):
    """A partner that consumes our catalog through a token-protected feed (and optional push webhook)."""

    name = models.CharField(max_length=100)
    slug = models.SlugField(max_length=50, unique=True)
    kind = models.CharField(max_length=20, choices=MarketplaceKind.choices, default=MarketplaceKind.GENERIC)
    is_active = models.BooleanField(default=True)
    token = models.CharField(max_length=64, unique=True, default=generate_token, editable=False)

    default_format = models.CharField(max_length=10, choices=FeedFormat.choices, default=FeedFormat.JSON)
    price_unit = models.CharField(max_length=10, choices=PriceUnit.choices, default=PriceUnit.TOMAN)
    price_markup_percent = models.SmallIntegerField(default=0, help_text="Marketplace-specific price adjustment (-50..200).")
    include_out_of_stock = models.BooleanField(default=False)
    min_stock = models.PositiveIntegerField(default=0)
    categories = models.ManyToManyField("catalog.Category", blank=True, related_name="marketplaces")

    utm_source = models.CharField(max_length=50, blank=True)
    utm_medium = models.CharField(max_length=50, default="price-comparison")

    publishing_enabled = models.BooleanField(
        default=False, help_text="When off, the Torob product API lists nothing, so no product is shown on the partner."
    )
    products_visible = models.BooleanField(
        default=False, help_text="Whether Torob may show the products it imported. Off = every product is kept deactivated on Torob."
    )
    order_tracking_enabled = models.BooleanField(
        default=False, help_text="When off, the Torob order tracking endpoint answers 403 and no order data is shared."
    )
    shop_api_token = models.CharField(max_length=200, blank=True, help_text="Torob Shop API token (write-only).")

    push_url = models.URLField(blank=True)
    push_secret = models.CharField(max_length=128, blank=True)

    def __str__(self) -> str:
        return self.name

    def regenerate_token(self) -> str:
        self.token = generate_token()
        self.save(update_fields=["token", "updated_at"])
        return self.token


class FeedLog(models.Model):
    """One feed request made by a marketplace crawler."""

    marketplace = models.ForeignKey(Marketplace, on_delete=models.CASCADE, related_name="feed_logs")
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)
    format = models.CharField(max_length=10)
    page = models.PositiveIntegerField(default=1)
    items = models.PositiveIntegerField(default=0)
    duration_ms = models.PositiveIntegerField(default=0)
    ip = models.GenericIPAddressField(null=True, blank=True)
    user_agent = models.CharField(max_length=300, blank=True)

    class Meta:
        ordering = ("-created_at",)


class PushLog(models.Model):
    """Outcome of a product-change webhook push."""

    marketplace = models.ForeignKey(Marketplace, on_delete=models.CASCADE, related_name="push_logs")
    product_id = models.PositiveBigIntegerField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)
    success = models.BooleanField(default=False)
    status_code = models.PositiveSmallIntegerField(null=True, blank=True)
    response = models.TextField(blank=True)

    class Meta:
        ordering = ("-created_at",)
