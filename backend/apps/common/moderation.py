from typing import TypeVar

from django.conf import settings
from django.db import models
from django.utils import timezone

from apps.common.models import ModeratedModel, ModerationStatus

ModeratedT = TypeVar("ModeratedT", bound=ModeratedModel)


def initial_status() -> str:
    """Status for newly submitted content: approved only when the store opted into auto-approval."""
    return ModerationStatus.APPROVED if settings.COMMUNITY_AUTO_APPROVE else ModerationStatus.PENDING


def moderate(item: ModeratedT, status: str, reason: str = "") -> ModeratedT:
    """Approve or reject an item and stamp the decision."""
    item.status = status
    item.rejection_reason = reason if status == ModerationStatus.REJECTED else ""
    item.moderated_at = timezone.now()
    item.save(update_fields=["status", "rejection_reason", "moderated_at", "updated_at"])
    return item


def status_counts(queryset: models.QuerySet) -> dict[str, int]:
    """Number of items per moderation status (all statuses always present)."""
    counts = {value: 0 for value in ModerationStatus.values}
    for row in queryset.values("status").annotate(total=models.Count("id")):
        counts[row["status"]] = row["total"]
    return counts
