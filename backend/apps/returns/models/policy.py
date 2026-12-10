from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models

from apps.common.models import TimeStampedModel
from apps.returns.messages import DEFAULT_TERMS


class ReturnPolicy(TimeStampedModel):
    """Singleton: the store's return rules, editable from the admin panel."""

    is_enabled = models.BooleanField(default=True, help_text="When off, customers cannot open new return requests.")
    window_days = models.PositiveSmallIntegerField(default=7, validators=[MinValueValidator(1), MaxValueValidator(90)], help_text="Days after delivery in which a return can be requested.")
    refund_shipping_on_store_fault = models.BooleanField(default=True, help_text="Refund the shipping fee when every unit of the order is returned because of the store's fault.")
    terms = models.TextField(blank=True, default=DEFAULT_TERMS, help_text="Conditions shown to customers on the policy page and the request form.")
    instructions = models.TextField(blank=True, help_text="How and where to send the goods back; shown after a request is approved.")

    @classmethod
    def load(cls) -> "ReturnPolicy":
        return cls.objects.first() or cls.objects.create()

    def __str__(self) -> str:
        return "return policy"


class ReturnFault(models.TextChoices):
    STORE = "store", "کوتاهی فروشگاه"
    CUSTOMER = "customer", "انتخاب مشتری"


class ReturnReason(TimeStampedModel):
    """A reason the customer can pick; it also tells who is at fault (drives the shipping refund)."""

    title = models.CharField(max_length=120)
    fault = models.CharField(max_length=10, choices=ReturnFault.choices, default=ReturnFault.CUSTOMER)
    requires_photo = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)
    sort_order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ("sort_order", "id")

    def __str__(self) -> str:
        return self.title
