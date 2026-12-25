from django.core.validators import MinValueValidator
from django.db import models
from django.db.models import Q

from apps.common.fields import WebPImageField
from apps.common.models import SeoModel, TimeStampedModel
from apps.common.rich_text import sanitize_rich_text


class ShippingMode(models.TextChoices):
    DEFAULT = "default", "روش‌های پیش‌فرض فروشگاه"
    SPECIAL = "special", "روش خاص (باربری و هماهنگی)"
    TIPAX = "tipax", "فقط تیپاکس (معمولی و پس‌کرایه)"
    FREIGHT_TIPAX = "freight_tipax", "باربری یا تیپاکس"


# Modes that offer a phone-arranged freight method, so the product must name one.
FREIGHT_MODES = frozenset({ShippingMode.SPECIAL, ShippingMode.FREIGHT_TIPAX})


class LiveProductManager(models.Manager):
    """Products that are not soft-deleted; the default manager, so every list, picker and lookup skips deleted ones."""

    def get_queryset(self) -> models.QuerySet:
        return super().get_queryset().filter(deleted_at__isnull=True)


class DeletedProductManager(models.Manager):
    """Soft-deleted products only."""

    def get_queryset(self) -> models.QuerySet:
        return super().get_queryset().filter(deleted_at__isnull=False)


class Product(SeoModel, TimeStampedModel):
    """A sellable product. Prices are integer Toman; cost_price is admin-only."""

    title = models.CharField(max_length=200)
    slug = models.SlugField(max_length=220, unique=True, allow_unicode=True)
    sku = models.CharField(max_length=60, unique=True)
    brand = models.ForeignKey("brands.Brand", null=True, blank=True, on_delete=models.PROTECT, related_name="products")
    category = models.ForeignKey("catalog.Category", on_delete=models.PROTECT, related_name="products")
    owner = models.ForeignKey("owners.Owner", on_delete=models.PROTECT, related_name="products")
    short_description = models.CharField(max_length=300, blank=True)
    description = models.TextField(blank=True)

    price = models.BigIntegerField()
    discount_percent = models.PositiveSmallIntegerField(default=0)
    discount_starts_at = models.DateTimeField(null=True, blank=True)
    discount_ends_at = models.DateTimeField(null=True, blank=True)
    cost_price = models.BigIntegerField(default=0, help_text="Purchase invoice price. Never exposed publicly.")
    insurance_cost = models.BigIntegerField(default=0)
    weight_grams = models.PositiveIntegerField(default=0)
    length_cm = models.PositiveSmallIntegerField(validators=[MinValueValidator(1)])
    width_cm = models.PositiveSmallIntegerField(validators=[MinValueValidator(1)])
    height_cm = models.PositiveSmallIntegerField(validators=[MinValueValidator(1)])

    option_title = models.CharField(max_length=40, blank=True, default="", db_default="", help_text="What the varieties of this product are called, e.g. the size or the capacity.")
    stock = models.PositiveIntegerField(default=0)
    reorder_level = models.PositiveIntegerField(default=0, help_text="Low-stock alert level for this product; 0 means use the global default.")
    sold_count = models.PositiveIntegerField(default=0, db_index=True)
    is_active = models.BooleanField(default=True, db_index=True)
    is_featured = models.BooleanField(default=False)
    is_returnable = models.BooleanField(default=True, help_text="Whether customers may return this product (see the return policy).")
    tracks_serials = models.BooleanField(default=False, help_text="Every unit has its own serial/IMEI, cost and warranty (phones and similar).")
    warranty_months = models.PositiveSmallIntegerField(default=0, help_text="Store warranty length counted from the sale; 0 means none.")
    warranty_info = models.CharField(max_length=300, blank=True, help_text="Warranty details shown to customers, e.g. the issuing company and length.")
    shipping_mode = models.CharField(max_length=20, choices=ShippingMode.choices, default=ShippingMode.DEFAULT)
    special_shipping_provider = models.ForeignKey(
        "shipping.ShippingProvider", null=True, blank=True, on_delete=models.PROTECT, related_name="+",
        limit_choices_to={"kind": "freight"}, help_text="Required when the shipping mode includes freight.",
    )
    deleted_at = models.DateTimeField(null=True, blank=True, editable=False, help_text="Set while the product is soft-deleted; unrelated to is_active.")

    objects = LiveProductManager()
    deleted_objects = DeletedProductManager()
    all_objects = models.Manager()

    class Meta:
        ordering = ("-created_at",)
        indexes = [
            models.Index(fields=["is_active", "category"], name="product_active_category_idx"),
            models.Index(fields=["is_active", "brand"], name="product_active_brand_idx"),
            models.Index(fields=["is_active", "stock"], name="product_active_stock_idx"),
        ]
        constraints = [
            models.CheckConstraint(condition=Q(discount_percent__lte=100), name="discount_percent_max_100"),
            models.CheckConstraint(condition=Q(price__gte=0), name="price_non_negative"),
        ]

    def __str__(self) -> str:
        return self.title

    @property
    def brand_name(self) -> str:
        """Name of the brand, or an empty string for a product without one."""
        return self.brand.name if self.brand else ""

    def save(self, *args, **kwargs) -> None:
        self.description = sanitize_rich_text(self.description)
        super().save(*args, **kwargs)


class ProductImageKind(models.TextChoices):
    # Values sort alphabetically in display order (journal first), which the model ordering relies on.
    JOURNAL = "journal", "ژورنالی"
    STORE = "store", "فروشگاه"


class ProductImage(models.Model):
    """Gallery image: an editorial (journal) shot or a real photo taken at the store.

    Ordering puts journal images first, so the cover (first image) is a journal shot whenever one exists.
    """

    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name="images")
    image = WebPImageField(upload_to="products/")
    kind = models.CharField(max_length=10, choices=ProductImageKind.choices, default=ProductImageKind.JOURNAL)
    alt = models.CharField(max_length=200, blank=True)
    sort_order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ("kind", "sort_order", "id")


class ProductAttributeValue(models.Model):
    """A product's value for one attribute (stored in the column matching the kind)."""

    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name="attribute_values")
    attribute = models.ForeignKey("catalog.AttributeDefinition", on_delete=models.CASCADE, related_name="values")
    option = models.ForeignKey("catalog.AttributeOption", null=True, blank=True, on_delete=models.PROTECT)
    value_text = models.CharField(max_length=255, blank=True)
    value_number = models.DecimalField(max_digits=14, decimal_places=3, null=True, blank=True)
    value_bool = models.BooleanField(null=True, blank=True)

    class Meta:
        constraints = [models.UniqueConstraint(fields=["product", "attribute"], name="uniq_product_attribute")]
