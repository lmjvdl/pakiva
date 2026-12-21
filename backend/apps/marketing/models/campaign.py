from django.conf import settings
from django.db import models

from apps.common.models import TimeStampedModel


class CampaignStatus(models.TextChoices):
    DRAFT = "draft", "پیش‌نویس"
    SENDING = "sending", "در حال ارسال"
    SENT = "sent", "ارسال‌شده"


class CampaignAudience(models.TextChoices):
    ALL = "all", "همه‌ی مشتریان دارای رضایت"
    BUYERS = "buyers", "مشتریانی که قبلاً خرید کرده‌اند"
    NON_BUYERS = "non_buyers", "مشتریانی که هنوز خرید نکرده‌اند"


class SmsCampaign(TimeStampedModel):
    """A promotional message sent to every consenting customer of an audience. The opt-out link is appended automatically."""

    title = models.CharField(max_length=100)
    body = models.TextField(help_text="Message text; may mention a discount code.")
    audience = models.CharField(max_length=12, choices=CampaignAudience.choices, default=CampaignAudience.ALL)
    discount_code = models.ForeignKey("marketing.DiscountCode", null=True, blank=True, on_delete=models.SET_NULL, related_name="campaigns")
    status = models.CharField(max_length=10, choices=CampaignStatus.choices, default=CampaignStatus.DRAFT, db_index=True)
    recipients_count = models.PositiveIntegerField(default=0)
    sent_at = models.DateTimeField(null=True, blank=True)
    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, on_delete=models.SET_NULL, related_name="+")

    class Meta:
        ordering = ("-created_at",)
