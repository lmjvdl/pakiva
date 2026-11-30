from django.db import models

from apps.common.models import TimeStampedModel


class Owner(TimeStampedModel):
    """The party a product belongs to (the store itself or a consignor). Admin-only data."""

    name = models.CharField(max_length=100, unique=True)
    mobile = models.CharField(max_length=11, blank=True)
    note = models.TextField(blank=True)
    is_active = models.BooleanField(default=True, db_index=True)

    class Meta:
        ordering = ("name",)

    def __str__(self) -> str:
        return self.name
