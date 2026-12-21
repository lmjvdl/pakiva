from django.conf import settings
from django.db import models

from apps.common.models import TimeStampedModel


class PartyKind(models.TextChoices):
    CUSTOMER = "customer", "مشتری"
    SUPPLIER = "supplier", "تأمین‌کننده"
    OTHER = "other", "سایر"


class Party(TimeStampedModel):
    """A detail (tafsili) account: someone the shop owes or is owed by."""

    name = models.CharField(max_length=150)
    kind = models.CharField(max_length=10, choices=PartyKind.choices, default=PartyKind.CUSTOMER, db_index=True)
    mobile = models.CharField(max_length=20, blank=True)
    national_id = models.CharField(max_length=12, blank=True)
    note = models.CharField(max_length=300, blank=True)
    is_active = models.BooleanField(default=True)
    user = models.OneToOneField(settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.PROTECT, related_name="+")
    supplier = models.OneToOneField("inventory.Supplier", null=True, blank=True, on_delete=models.PROTECT, related_name="+")

    class Meta:
        ordering = ("name", "id")

    def __str__(self) -> str:
        return self.name
