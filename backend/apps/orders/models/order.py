from django.conf import settings
from django.db import models

from apps.catalog.models.color import variant_label
from apps.common.models import TimeStampedModel


class OrderStatus(models.TextChoices):
    PENDING_PAYMENT = "pending_payment", "در انتظار پرداخت"
    PAID = "paid", "پرداخت‌شده"
    PROCESSING = "processing", "در حال پردازش"
    PACKING = "packing", "در حال بسته‌بندی"
    SHIPPED = "shipped", "ارسال‌شده"
    DELIVERED = "delivered", "تحویل‌شده"
    CANCELLED = "cancelled", "لغو‌شده"


class Order(TimeStampedModel):
    """A purchase with price/address snapshots so later catalog edits never change history."""

    number = models.CharField(max_length=20, unique=True, editable=False)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="orders")
    status = models.CharField(max_length=20, choices=OrderStatus.choices, default=OrderStatus.PENDING_PAYMENT, db_index=True)

    address = models.ForeignKey("accounts.Address", null=True, blank=True, on_delete=models.SET_NULL, related_name="orders")
    receiver_name = models.CharField(max_length=100)
    receiver_mobile = models.CharField(max_length=11)
    province = models.CharField(max_length=60)
    city = models.CharField(max_length=60)
    postal_code = models.CharField(max_length=10)
    address_line = models.TextField()

    items_total = models.BigIntegerField()
    insurance_total = models.BigIntegerField(default=0)
    discount_code = models.CharField(max_length=30, blank=True)
    discount_amount = models.BigIntegerField(default=0, help_text="Toman taken off the items total by the discount code.")
    shipping_cost = models.BigIntegerField(default=0)
    gateway_fee = models.BigIntegerField(default=0)
    shipping_provider = models.CharField(max_length=100, blank=True)
    shipping_is_pickup = models.BooleanField(default=False, help_text="The customer collects the order at the store; nothing is sent.")
    shipping_pay_on_delivery = models.BooleanField(default=False, help_text="The customer pays the carrier fee to the courier at delivery.")
    shipping_needs_coordination = models.BooleanField(default=False, help_text="Shipping cost is agreed by phone after the order (freight).")
    shipping_provider_ref = models.ForeignKey("shipping.ShippingProvider", on_delete=models.SET_NULL, null=True, blank=True, related_name="+")
    destination_city = models.ForeignKey("geo.City", on_delete=models.SET_NULL, null=True, blank=True, related_name="+")
    parcel_weight_grams = models.PositiveIntegerField(default=0)
    parcel_length_cm = models.PositiveIntegerField(default=0)
    parcel_width_cm = models.PositiveIntegerField(default=0)
    parcel_height_cm = models.PositiveIntegerField(default=0)
    total = models.BigIntegerField()

    tracking_code = models.CharField(max_length=60, blank=True)
    torob_clid = models.CharField(max_length=64, blank=True, db_index=True, help_text="Torob click id captured when the visitor arrived from Torob.")
    paid_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ("-created_at",)
        indexes = [models.Index(fields=["status", "paid_at"], name="order_status_paid_idx")]


class OrderItem(models.Model):
    """Snapshot of a purchased product line (includes cost price for profit reports)."""

    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="items")
    product = models.ForeignKey("catalog.Product", on_delete=models.SET_NULL, null=True, related_name="+")
    variant = models.ForeignKey("catalog.ProductVariant", on_delete=models.SET_NULL, null=True, blank=True, related_name="+")
    option_name = models.CharField(max_length=60, blank=True, default="", db_default="")
    color_name = models.CharField(max_length=40, blank=True)
    color_hex = models.CharField(max_length=7, blank=True)
    title = models.CharField(max_length=200)
    sku = models.CharField(max_length=60)
    brand_name = models.CharField(max_length=100)
    owner_name = models.CharField(max_length=100, blank=True)
    quantity = models.PositiveIntegerField()
    original_price = models.BigIntegerField()
    discount_percent = models.PositiveSmallIntegerField(default=0)
    unit_price = models.BigIntegerField()
    cost_price = models.BigIntegerField(default=0)
    insurance_cost = models.BigIntegerField(default=0)
    is_returnable = models.BooleanField(default=True, help_text="Snapshot of the product's returnable flag at purchase time.")
    returned_quantity = models.PositiveIntegerField(default=0, help_text="Units refunded through a return; reports count the line net of these.")
    restocked_quantity = models.PositiveIntegerField(default=0, help_text="Returned units that went back to stock (the rest are a loss at cost price).")

    @property
    def variant_label(self) -> str:
        return variant_label(self.option_name, self.color_name)


class OrderStatusEvent(models.Model):
    """One entry of an order's status history, shown to the customer as a timeline."""

    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="events")
    status = models.CharField(max_length=20, choices=OrderStatus.choices)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("created_at", "id")
