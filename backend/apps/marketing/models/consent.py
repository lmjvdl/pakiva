from django.conf import settings
from django.db import models

from apps.common.models import TimeStampedModel


class MarketingConsent(TimeStampedModel):
    """Whether a customer agreed to promotional SMS. No row means no consent."""

    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="marketing_consent")
    is_subscribed = models.BooleanField(default=False, db_index=True)
    subscribed_at = models.DateTimeField(null=True, blank=True)
    unsubscribed_at = models.DateTimeField(null=True, blank=True)
