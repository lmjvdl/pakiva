import uuid
from pathlib import PurePath

from django.conf import settings
from django.db import models

from apps.common.models import TimeStampedModel
from apps.common.storage import private_storage
from apps.returns.models.policy import ReturnFault, ReturnReason


class ReturnStatus(models.TextChoices):
    REQUESTED = "requested", "در انتظار بررسی"
    APPROVED = "approved", "تأییدشده، در انتظار ارسال کالا"
    RECEIVED = "received", "کالا دریافت شد، در انتظار بازپرداخت"
    REFUNDED = "refunded", "بازپرداخت شد"
    REJECTED = "rejected", "ردشده"
    CANCELLED = "cancelled", "لغوشده"


# Statuses in which a request still holds its units, so they cannot be requested again.
HOLDING_STATUSES = (ReturnStatus.REQUESTED, ReturnStatus.APPROVED, ReturnStatus.RECEIVED, ReturnStatus.REFUNDED)


class ReturnRequest(TimeStampedModel):
    """One customer return of one or more lines of a delivered order."""

    number = models.CharField(max_length=20, unique=True, editable=False)
    order = models.ForeignKey("orders.Order", on_delete=models.PROTECT, related_name="return_requests")
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="return_requests")
    status = models.CharField(max_length=12, choices=ReturnStatus.choices, default=ReturnStatus.REQUESTED, db_index=True)
    customer_note = models.TextField(blank=True, max_length=1000)
    refund_iban = models.CharField(max_length=26, blank=True, help_text="Where the refund is sent (IBAN). Visible only to the owner and staff.")
    refund_holder = models.CharField(max_length=100, blank=True)
    return_tracking_code = models.CharField(max_length=60, blank=True, help_text="Tracking code of the parcel the customer sends back.")
    admin_response = models.TextField(blank=True, max_length=1000, help_text="Public answer shown to the customer.")
    admin_note = models.TextField(blank=True, max_length=1000, help_text="Internal note; never exposed to the customer.")
    items_refund = models.BigIntegerField(default=0)
    shipping_refund = models.BigIntegerField(default=0)
    adjustment = models.BigIntegerField(default=0, help_text="Staff correction added to the refund (negative to deduct).")
    adjustment_note = models.CharField(max_length=300, blank=True)
    refund_amount = models.BigIntegerField(default=0)
    refund_reference = models.CharField(max_length=100, blank=True)
    decided_at = models.DateTimeField(null=True, blank=True)
    received_at = models.DateTimeField(null=True, blank=True)
    refunded_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ("-created_at",)

    def __str__(self) -> str:
        return self.number


class ReturnItem(models.Model):
    """A returned order line; titles and prices are snapshots so history survives catalog edits."""

    request = models.ForeignKey(ReturnRequest, on_delete=models.CASCADE, related_name="items")
    order_item = models.ForeignKey("orders.OrderItem", on_delete=models.SET_NULL, null=True, related_name="return_items")
    title = models.CharField(max_length=200)
    sku = models.CharField(max_length=60)
    option_name = models.CharField(max_length=60, blank=True, default="", db_default="")
    color_name = models.CharField(max_length=40, blank=True)
    quantity = models.PositiveIntegerField()
    unit_price = models.BigIntegerField()
    insurance_cost = models.BigIntegerField(default=0)
    reason = models.ForeignKey(ReturnReason, on_delete=models.SET_NULL, null=True, related_name="+")
    reason_title = models.CharField(max_length=120)
    reason_fault = models.CharField(max_length=10, choices=ReturnFault.choices)
    note = models.CharField(max_length=500, blank=True)
    accepted_quantity = models.PositiveIntegerField(null=True, blank=True, help_text="Set at inspection.")
    restocked_quantity = models.PositiveIntegerField(default=0)
    inspection_note = models.CharField(max_length=300, blank=True)

    class Meta:
        ordering = ("id",)


def photo_path(instance: "ReturnPhoto", filename: str) -> str:
    """Unguessable storage name that keeps only the extension."""
    return f"returns/{uuid.uuid4().hex}{PurePath(filename).suffix.lower()}"


class ReturnPhoto(models.Model):
    """Evidence photo, stored privately and served only through authenticated views."""

    request = models.ForeignKey(ReturnRequest, on_delete=models.CASCADE, related_name="photos")
    file = models.FileField(upload_to=photo_path, storage=private_storage)
    original_name = models.CharField(max_length=200)
    size = models.PositiveIntegerField()


class ReturnEvent(models.Model):
    """One entry of a request's history, shown to the customer as a timeline."""

    request = models.ForeignKey(ReturnRequest, on_delete=models.CASCADE, related_name="events")
    status = models.CharField(max_length=12, choices=ReturnStatus.choices)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("created_at", "id")
