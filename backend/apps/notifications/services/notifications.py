from datetime import timedelta
from typing import Any

from django.db import transaction
from django.db.models import Count, Exists, OuterRef, QuerySet
from django.utils import timezone

from apps.accounts.models import User
from apps.common.realtime import visible_event_keys
from apps.notifications.models import AdminNotification, AdminNotificationRead
from apps.rbac.services.access import permission_check

RETENTION_DAYS = 30


def recent_for(user: User) -> QuerySet[AdminNotification]:
    """Notifications of the sections this user may open, inside the retention window, annotated with their read state."""
    since = timezone.now() - timedelta(days=RETENTION_DAYS)
    read = AdminNotificationRead.objects.filter(user=user, notification=OuterRef("pk"))
    return AdminNotification.objects.filter(created_at__gte=since, key__in=visible_event_keys(permission_check(user))).annotate(is_read=Exists(read))


def unread_summary(user: User) -> dict[str, Any]:
    """Total unread count plus the count per category."""
    rows = recent_for(user).filter(is_read=False).values("category").annotate(n=Count("pk"))
    by_category = {row["category"]: row["n"] for row in rows}
    return {"unread": sum(by_category.values()), "by_category": by_category}


def mark_read(user: User, ids: list[int]) -> None:
    existing = set(AdminNotificationRead.objects.filter(user=user, notification_id__in=ids).values_list("notification_id", flat=True))
    valid = set(AdminNotification.objects.filter(pk__in=ids).values_list("pk", flat=True)) - existing
    AdminNotificationRead.objects.bulk_create([AdminNotificationRead(user=user, notification_id=pk) for pk in valid], ignore_conflicts=True)


def mark_unread(user: User, ids: list[int]) -> None:
    AdminNotificationRead.objects.filter(user=user, notification_id__in=ids).delete()


@transaction.atomic
def mark_all_read(user: User, category: str = "") -> None:
    unread = recent_for(user).filter(is_read=False)
    if category:
        unread = unread.filter(category=category)
    mark_read(user, list(unread.values_list("pk", flat=True)))


def prune_old() -> int:
    """Delete notifications older than the retention window (their read rows cascade)."""
    cutoff = timezone.now() - timedelta(days=RETENTION_DAYS)
    return AdminNotification.objects.filter(created_at__lt=cutoff).delete()[0]
