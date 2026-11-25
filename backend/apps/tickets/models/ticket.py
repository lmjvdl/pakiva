import uuid
from pathlib import PurePath

from django.conf import settings
from django.db import models

from apps.common.models import TimeStampedModel
from apps.common.storage import private_storage


class Priority(models.TextChoices):
    LOW = "low", "کم"
    NORMAL = "normal", "متوسط"
    HIGH = "high", "زیاد"
    URGENT = "urgent", "فوری"


class TicketStatus(models.TextChoices):
    OPEN = "open", "باز"
    ANSWERED = "answered", "پاسخ داده شد"
    CUSTOMER_REPLY = "customer_reply", "پاسخ مشتری"
    CLOSED = "closed", "بسته"


class Department(TimeStampedModel):
    """Support department with its own response-time target (SLA)."""

    name = models.CharField(max_length=100)
    slug = models.SlugField(max_length=100, unique=True, allow_unicode=True)
    description = models.CharField(max_length=300, blank=True)
    response_sla_hours = models.PositiveIntegerField(default=24)
    is_active = models.BooleanField(default=True)
    sort_order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ("sort_order", "name")

    def __str__(self) -> str:
        return self.name


class Ticket(TimeStampedModel):
    """A support conversation between a customer and the support team."""

    number = models.CharField(max_length=20, unique=True, editable=False)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="tickets")
    department = models.ForeignKey(Department, on_delete=models.PROTECT, related_name="tickets")
    subject = models.CharField(max_length=200)
    priority = models.CharField(max_length=10, choices=Priority.choices, default=Priority.NORMAL, db_index=True)
    status = models.CharField(max_length=15, choices=TicketStatus.choices, default=TicketStatus.OPEN, db_index=True)
    order = models.ForeignKey("orders.Order", null=True, blank=True, on_delete=models.SET_NULL, related_name="tickets")
    assigned_to = models.ForeignKey(
        settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL, related_name="assigned_tickets"
    )
    first_response_at = models.DateTimeField(null=True, blank=True)
    last_activity_at = models.DateTimeField(db_index=True)
    sla_due_at = models.DateTimeField(null=True, blank=True, db_index=True)
    closed_at = models.DateTimeField(null=True, blank=True)
    rating = models.PositiveSmallIntegerField(null=True, blank=True)

    class Meta:
        ordering = ("-last_activity_at",)


class TicketMessage(models.Model):
    """One message in a ticket. Internal notes are visible to staff only."""

    ticket = models.ForeignKey(Ticket, on_delete=models.CASCADE, related_name="messages")
    author = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="+")
    is_staff = models.BooleanField(default=False)
    is_internal = models.BooleanField(default=False)
    body = models.TextField(max_length=5000)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("created_at", "id")


def attachment_path(instance: "TicketAttachment", filename: str) -> str:
    """Unguessable storage name that keeps only the extension."""
    return f"tickets/{uuid.uuid4().hex}{PurePath(filename).suffix.lower()}"


class TicketAttachment(models.Model):
    message = models.ForeignKey(TicketMessage, on_delete=models.CASCADE, related_name="attachments")
    file = models.FileField(upload_to=attachment_path, storage=private_storage)
    original_name = models.CharField(max_length=200)
    size = models.PositiveIntegerField()
