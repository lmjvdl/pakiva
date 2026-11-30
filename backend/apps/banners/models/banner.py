from django.db import models
from django.utils import timezone

from apps.common.fields import WebPImageField
from apps.common.models import TimeStampedModel


class BannerTone(models.TextChoices):
    PRIMARY = "primary", "رنگ اصلی"
    ACCENT = "accent", "رنگ تأکیدی"


class Banner(TimeStampedModel):
    """Homepage hero slide (image optional; falls back to a themed color block)."""

    title = models.CharField(max_length=100)
    subtitle = models.CharField(max_length=200, blank=True)
    image = WebPImageField(upload_to="banners/", blank=True)
    href = models.CharField(max_length=300, default="/")
    tone = models.CharField(max_length=10, choices=BannerTone.choices, default=BannerTone.PRIMARY)
    sort_order = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)
    starts_at = models.DateTimeField(null=True, blank=True)
    ends_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ("sort_order", "-created_at")

    def is_live(self) -> bool:
        now = timezone.now()
        return self.is_active and (not self.starts_at or self.starts_at <= now) and (not self.ends_at or self.ends_at > now)
