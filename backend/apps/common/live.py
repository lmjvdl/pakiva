"""What the admin panel shows live; pushed over the WebSocket so no screen has to poll for it."""
from typing import Any

from apps.accounts.models import User
from apps.common import presence
from apps.notifications.services.notifications import unread_summary
from apps.rbac.services.access import is_admin_staff, user_has_permission
from apps.reports.codenames import REPORT_VIEW
from apps.reports.selectors.others import live_counters


def live_snapshot(user_id: int) -> dict[str, Any] | None:
    """Current numbers for one staff member, limited to what they may see; None once they lost access to the panel."""
    user = User.objects.filter(pk=user_id).first()
    if user is None or not is_admin_staff(user):
        return None
    return {
        "type": "snapshot",
        "online": presence.online_count() if user.is_superuser else None,
        "counts": live_counters() if user_has_permission(user, REPORT_VIEW) else {},
        "notifications": unread_summary(user),
    }
