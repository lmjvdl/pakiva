from django.db import models

from apps.common.models.base import TimeStampedModel


class ModerationStatus(models.TextChoices):
    PENDING = "pending", "در انتظار بررسی"
    APPROVED = "approved", "تأییدشده"
    REJECTED = "rejected", "ردشده"


class ModeratedModel(TimeStampedModel):
    """Abstract user-generated content that staff must approve before it is public."""

    status = models.CharField(max_length=10, choices=ModerationStatus.choices, default=ModerationStatus.PENDING, db_index=True)
    rejection_reason = models.CharField(max_length=300, blank=True)
    moderated_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        abstract = True
