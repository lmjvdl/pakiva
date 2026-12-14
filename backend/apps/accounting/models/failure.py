from django.db import models
from django.db.models import Q

from apps.common.models import TimeStampedModel


class PostingFailure(TimeStampedModel):
    """A business event whose journal entry could not be posted (no fiscal year, no cash box, ...). Retried from the admin."""

    source_type = models.CharField(max_length=40)
    source_id = models.CharField(max_length=40)
    action = models.CharField(max_length=40)
    error = models.CharField(max_length=500)
    attempts = models.PositiveIntegerField(default=1)
    resolved_at = models.DateTimeField(null=True, blank=True, db_index=True)

    class Meta:
        ordering = ("-created_at", "-id")
        constraints = [
            models.UniqueConstraint(fields=("source_type", "source_id", "action"), condition=Q(resolved_at__isnull=True), name="posting_failure_open_unique"),
        ]
