from django.db import models

from apps.common.models import TimeStampedModel


class SmsProviderKind(models.TextChoices):
    CONSOLE = "console", "کنسول (آزمایشی)"
    KAVENEGAR = "kavenegar", "کاوه‌نگار"
    MELIPAYAMAK = "melipayamak", "ملی‌پیامک"


class SmsProvider(TimeStampedModel):
    """Configurable SMS gateway. Secrets are write-only in the admin API."""

    kind = models.CharField(max_length=20, choices=SmsProviderKind.choices)
    title = models.CharField(max_length=100)
    api_key = models.CharField(max_length=255, blank=True)
    username = models.CharField(max_length=100, blank=True)
    password = models.CharField(max_length=255, blank=True)
    sender = models.CharField(max_length=30, blank=True)
    is_active = models.BooleanField(default=True)
    is_default = models.BooleanField(default=False)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["is_default"], condition=models.Q(is_default=True), name="uniq_default_sms_provider")
        ]

    def __str__(self) -> str:
        return self.title


class SmsTemplate(TimeStampedModel):
    """Message body with {placeholders}, addressed by a stable key."""

    key = models.SlugField(max_length=50, unique=True)
    title = models.CharField(max_length=100)
    body = models.TextField()
    is_active = models.BooleanField(default=True)


class SmsLog(models.Model):
    """Outcome of one send attempt."""

    mobile = models.CharField(max_length=11, db_index=True)
    text = models.TextField()
    provider = models.CharField(max_length=100, blank=True)
    success = models.BooleanField(default=False)
    response = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ("-created_at",)
