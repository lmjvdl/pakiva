from django.db import models

from apps.common.models import TimeStampedModel


class ChannelGroup(TimeStampedModel):
    """A titled section of the contact page that groups channel types (e.g. direct contact, Iranian messengers)."""

    title = models.CharField(max_length=100)
    description = models.CharField(max_length=300, blank=True)
    sort_order = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ("sort_order", "id")

    def __str__(self) -> str:
        return self.title
