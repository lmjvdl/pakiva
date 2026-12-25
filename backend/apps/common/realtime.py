"""Live admin notifications over WebSocket (Django Channels), one group for the whole admin panel."""
from __future__ import annotations

import logging
from collections.abc import Callable
from typing import TYPE_CHECKING, Any

from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer
from django.db import transaction

from apps.auditlog.codenames import AUDIT_VIEW
from apps.buyerphotos.codenames import BUYER_PHOTO_MODERATE
from apps.comments.codenames import COMMENT_MODERATE
from apps.errorlog.codenames import ERROR_VIEW
from apps.feedback.codenames import FEEDBACK_MANAGE
from apps.inventory.codenames import INVENTORY_VIEW
from apps.orders.codenames import ORDER_VIEW
from apps.qa.codenames import QA_MODERATE
from apps.returns.codenames import RETURN_VIEW
from apps.reviews.codenames import REVIEW_MODERATE
from apps.tickets.codenames import TICKET_VIEW

if TYPE_CHECKING:
    from apps.notifications.models import AdminNotification

ADMIN_GROUP = "admin_events"
logger = logging.getLogger(__name__)

# One entry per live event the admin panel reacts to. `key` must match the matching counter in
# apps.reports.selectors.others.live_counters, so the frontend can bump the same sidebar badge.
# `sound` names a distinct tone pattern (see frontend lib/realtime/sound.ts) so each event is recognisable by ear.
EVENT_DEFS: dict[str, dict[str, str]] = {
    "order_placed": {"title": "ثبت سفارش جدید", "url": "/admin/orders", "sound": "order", "category": "orders", "severity": "info"},
    "orders_to_process": {"title": "سفارش جدید", "url": "/admin/orders?status=paid", "sound": "order", "category": "orders", "severity": "success"},
    "open_tickets": {"title": "تیکت پشتیبانی", "url": "/admin/tickets", "sound": "ticket", "category": "support", "severity": "info"},
    "pending_reviews": {"title": "دیدگاه جدید", "url": "/admin/reviews", "sound": "review", "category": "community", "severity": "info"},
    "pending_buyer_photos": {"title": "تصویر جدید خریدار", "url": "/admin/buyer-photos", "sound": "review", "category": "community", "severity": "info"},
    "pending_questions": {"title": "پرسش جدید", "url": "/admin/questions", "sound": "question", "category": "community", "severity": "info"},
    "pending_comments": {"title": "دیدگاه مقاله", "url": "/admin/comments", "sound": "comment", "category": "community", "severity": "info"},
    "low_stock": {"title": "کمبود موجودی", "url": "/admin/inventory/stock?status=low", "sound": "stock", "category": "inventory", "severity": "warning"},
    "new_feedback": {"title": "انتقاد یا پیشنهاد جدید", "url": "/admin/feedback", "sound": "feedback", "category": "community", "severity": "info"},
    "pending_returns": {"title": "درخواست مرجوعی", "url": "/admin/returns?status=requested", "sound": "ticket", "category": "orders", "severity": "warning"},
    "cancellations_to_refund": {"title": "لغو سفارش و بازپرداخت", "url": "/admin/orders?refund=pending", "sound": "ticket", "category": "orders", "severity": "warning"},
    "service_error": {"title": "خطای سرویس خارجی", "url": "/admin/errors", "sound": "stock", "category": "system", "severity": "danger"},
    "admin_login_locked": {"title": "تلاش مشکوک برای ورود", "url": "/admin", "sound": "stock", "category": "system", "severity": "danger"},
}


# The panel permission that opens each event's section: whoever lacks it never receives the event, live or stored.
EVENT_PERMISSIONS: dict[str, str] = {
    "order_placed": ORDER_VIEW,
    "orders_to_process": ORDER_VIEW,
    "open_tickets": TICKET_VIEW,
    "pending_reviews": REVIEW_MODERATE,
    "pending_buyer_photos": BUYER_PHOTO_MODERATE,
    "pending_questions": QA_MODERATE,
    "pending_comments": COMMENT_MODERATE,
    "low_stock": INVENTORY_VIEW,
    "new_feedback": FEEDBACK_MANAGE,
    "pending_returns": RETURN_VIEW,
    "cancellations_to_refund": ORDER_VIEW,
    "service_error": ERROR_VIEW,
    "admin_login_locked": AUDIT_VIEW,
}


def visible_event_keys(allowed: Callable[[str], bool]) -> list[str]:
    """Event keys a staff member may see, given their permission test."""
    return [key for key, codename in EVENT_PERMISSIONS.items() if allowed(codename)]


def _store(key: str, message: str, definition: dict[str, str]) -> AdminNotification | None:
    """Persist the event for the notification centre; a failure here must not stop the live broadcast."""
    from apps.notifications.models import AdminNotification

    try:
        with transaction.atomic():
            return AdminNotification.objects.create(
                key=key, category=definition["category"], severity=definition["severity"],
                title=definition["title"], message=message[:300], url=definition["url"],
            )
    except Exception:  # noqa: BLE001
        logger.exception("Could not store admin notification %s", key)
        return None


def publish_event(key: str, message: str) -> None:
    """Broadcast one live event to every connected admin. Never raises: a missing/unreachable
    channel layer (e.g. in a management command run without Redis) must not break the caller."""
    definition = EVENT_DEFS.get(key)
    if definition is None:
        return
    notification = _store(key, message, definition)
    layer = get_channel_layer()
    if layer is None:
        return
    payload: dict[str, Any] = {
        "type": "admin.event", "key": key, "message": message, **definition,
        "id": notification.pk if notification else None,
        "created_at": notification.created_at.isoformat() if notification else None,
    }
    try:
        async_to_sync(layer.group_send)(ADMIN_GROUP, payload)
    except Exception:  # noqa: BLE001 - a notification must never fail the request that triggered it
        pass
