from django.db import models

from apps.common.fields import WebPImageField
from apps.common.models import TimeStampedModel


class StoreProfile(TimeStampedModel):
    """Singleton: the shop identity printed in the letterhead of invoices and contract sheets."""

    name = models.CharField(max_length=120, blank=True, help_text="Brand name shown in the header.")
    legal_name = models.CharField(max_length=160, blank=True, help_text="Registered (legal) name for official invoices.")
    logo = WebPImageField(upload_to="store/", blank=True, max_side=800)
    phone = models.CharField(max_length=60, blank=True)
    address = models.CharField(max_length=300, blank=True)
    postal_code = models.CharField(max_length=10, blank=True)
    economic_code = models.CharField(max_length=20, blank=True)
    national_id = models.CharField(max_length=20, blank=True, help_text="Legal-entity national ID (shenase melli).")
    registration_number = models.CharField(max_length=30, blank=True)
    website = models.CharField(max_length=120, blank=True)
    contract_terms = models.TextField(blank=True, help_text="One clause per line, printed on installment contract sheets.")
    footer_note = models.CharField(max_length=300, blank=True)

    class Meta:
        verbose_name_plural = "store profile"

    @classmethod
    def load(cls) -> "StoreProfile":
        return cls.objects.get_or_create(pk=1)[0]
