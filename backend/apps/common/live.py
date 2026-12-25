"""What the admin panel shows live; pushed over the WebSocket so no screen has to poll for it."""
from typing import Any

from apps.accounts.models import User
from apps.common import presence
from apps.common.realtime import visible_event_keys
from apps.notifications.services.notifications import unread_summary
from apps.rbac.services.access import is_admin_staff, permission_check
from apps.reports.codenames import REPORT_VIEW
from apps.reports.selectors.others import live_counters


def live_snapshot(user_id: int) -> dict[str, Any] | None:
    """Current numbers for one staff member, limited to what they may see; None once they lost access to the panel."""
    user = User.objects.filter(pk=user_id).first()
    if user is None or not is_admin_staff(user):
        return None
    allowed = permission_check(user)
    return {
        "type": "snapshot",
        "online": presence.online_count() if allowed(REPORT_VIEW) else None,
        "counts": live_counters(allowed),
        "notifications": unread_summary(user),
    }


def may_receive(user_id: int, event_key: str) -> bool:
    """Whether a live event belongs to a section this staff member may open; read anew, so a changed role applies at once."""
    user = User.objects.filter(pk=user_id).first()
    return user is not None and event_key in visible_event_keys(permission_check(user))
