"""Live admin notifications over WebSocket (Django Channels), one group for the whole admin panel."""
from __future__ import annotations

from typing import Any

from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer

ADMIN_GROUP = "admin_events"

# One entry per live event the admin panel reacts to. `key` must match the matching counter in
# apps.reports.selectors.others.live_counters, so the frontend can bump the same sidebar badge.
# `sound` names a distinct tone pattern (see frontend lib/realtime/sound.ts) so each event is recognisable by ear.
EVENT_DEFS: dict[str, dict[str, str]] = {
    "orders_to_process": {"title": "سفارش جدید", "url": "/admin/orders?status=paid", "sound": "order"},
    "open_tickets": {"title": "تیکت پشتیبانی", "url": "/admin/tickets", "sound": "ticket"},
    "pending_reviews": {"title": "دیدگاه جدید", "url": "/admin/reviews", "sound": "review"},
    "pending_buyer_photos": {"title": "تصویر جدید خریدار", "url": "/admin/buyer-photos", "sound": "review"},
    "pending_questions": {"title": "پرسش جدید", "url": "/admin/questions", "sound": "question"},
    "pending_comments": {"title": "دیدگاه مقاله", "url": "/admin/comments", "sound": "comment"},
    "low_stock": {"title": "کمبود موجودی", "url": "/admin/inventory/stock?status=low", "sound": "stock"},
    "new_feedback": {"title": "انتقاد یا پیشنهاد جدید", "url": "/admin/feedback", "sound": "feedback"},
    "pending_returns": {"title": "درخواست مرجوعی", "url": "/admin/returns?status=requested", "sound": "ticket"},
}


def publish_event(key: str, message: str) -> None:
    """Broadcast one live event to every connected admin. Never raises: a missing/unreachable
    channel layer (e.g. in a management command run without Redis) must not break the caller."""
    definition = EVENT_DEFS.get(key)
    if definition is None:
        return
    layer = get_channel_layer()
    if layer is None:
        return
    payload: dict[str, Any] = {"type": "admin.event", "key": key, "message": message, **definition}
    try:
        async_to_sync(layer.group_send)(ADMIN_GROUP, payload)
    except Exception:  # noqa: BLE001 - a notification must never fail the request that triggered it
        pass
