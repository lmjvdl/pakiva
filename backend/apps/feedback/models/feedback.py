from django.conf import settings
from django.db import models

from apps.common.models import TimeStampedModel


class FeedbackKind(models.TextChoices):
    SUGGESTION = "suggestion", "پیشنهاد"
    CRITICISM = "criticism", "انتقاد"
    COMPLAINT = "complaint", "شکایت"
    PRAISE = "praise", "تشکر و قدردانی"


class FeedbackTopic(models.TextChoices):
    WEBSITE = "website", "سایت و تجربه‌ی کاربری"
    PRODUCTS = "products", "محصولات و تنوع کالا"
    PRICES = "prices", "قیمت و تخفیف‌ها"
    SHIPPING = "shipping", "ارسال و بسته‌بندی"
    SUPPORT = "support", "پشتیبانی"
    OTHER = "other", "سایر موارد"


class FeedbackStatus(models.TextChoices):
    NEW = "new", "جدید"
    REVIEWING = "reviewing", "در حال بررسی"
    RESOLVED = "resolved", "بررسی‌شده"
    ARCHIVED = "archived", "بایگانی"


class Feedback(TimeStampedModel):
    """A criticism, suggestion or complaint. Guests may send one (contact optional); staff can answer it."""

    code = models.CharField(max_length=12, unique=True, editable=False)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL, related_name="feedback")
    kind = models.CharField(max_length=12, choices=FeedbackKind.choices, db_index=True)
    topic = models.CharField(max_length=12, choices=FeedbackTopic.choices, default=FeedbackTopic.OTHER, db_index=True)
    message = models.TextField(max_length=2000)
    satisfaction = models.PositiveSmallIntegerField(null=True, blank=True)
    name = models.CharField(max_length=80, blank=True)
    mobile = models.CharField(max_length=11, blank=True)
    email = models.EmailField(blank=True)
    status = models.CharField(max_length=10, choices=FeedbackStatus.choices, default=FeedbackStatus.NEW, db_index=True)
    admin_note = models.TextField(max_length=1000, blank=True)
    response = models.TextField(max_length=1000, blank=True)
    responded_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ("-created_at", "-id")
        verbose_name_plural = "feedback"

    def __str__(self) -> str:
        return self.code
