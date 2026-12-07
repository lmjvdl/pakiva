from django.db import models

from apps.common.models import TimeStampedModel


class ContactChannel(TimeStampedModel):
    """One contact channel shown on the contact page (a number, an address or a messenger id/link)."""

    type = models.ForeignKey("contact.ChannelType", on_delete=models.PROTECT, related_name="channels")
    label = models.CharField(max_length=60, blank=True, help_text="Optional caption, e.g. the department name.")
    description = models.CharField(max_length=300, blank=True, help_text="Short note shown under the channel, e.g. when to use it.")
    value = models.CharField(max_length=300, help_text="Number, e-mail, username or full https link.")
    sort_order = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ("sort_order", "id")

    def __str__(self) -> str:
        return f"{self.type}: {self.value}"
