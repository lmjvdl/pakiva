from django.db import models

from apps.common.models import TimeStampedModel
from apps.contact.validators.logo import validate_logo


class ValueType(models.TextChoices):
    """What the admin types in for a channel; drives validation of the value."""

    PHONE = "phone", "Phone number"
    NUMBER = "number", "Mobile number of a messenger account"
    EMAIL = "email", "E-mail address"
    URL = "url", "Full http(s) link"
    HANDLE = "handle", "Username or full link"


class ChannelAction(models.TextChoices):
    """Behaviour class of a channel; the hero shows one-tap buttons for call/sms/mail types."""

    CALL = "call", "Call"
    SMS = "sms", "SMS"
    MAIL = "mail", "Mail"
    CHAT = "chat", "Chat"
    VISIT = "visit", "Visit"
    NONE = "none", "No action"


def logo_path(instance: "ChannelType", filename: str) -> str:
    return f"contact/{instance.key}-{filename}"


class ChannelType(TimeStampedModel):
    """A kind of contact channel (a messenger, social network, phone, ...) with its logo and how to build its link."""

    key = models.SlugField(max_length=40, unique=True)
    name = models.CharField(max_length=60)
    group = models.ForeignKey("contact.ChannelGroup", on_delete=models.PROTECT, related_name="types")
    logo = models.FileField(upload_to=logo_path, validators=[validate_logo])
    value_type = models.CharField(max_length=10, choices=ValueType.choices, default=ValueType.HANDLE)
    link_template = models.CharField(
        max_length=300, blank=True,
        help_text="Placeholders: {value}, {digits} (digits and +), {number} (international digits, no +). Empty = not clickable.",
    )
    action = models.CharField(max_length=10, choices=ChannelAction.choices, default=ChannelAction.VISIT)
    action_label = models.CharField(max_length=40, blank=True)
    sort_order = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ("group__sort_order", "sort_order", "id")

    def __str__(self) -> str:
        return self.name
