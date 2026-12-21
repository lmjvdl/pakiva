import logging
from typing import Any

from django.db import transaction

from apps.accounts.models import User
from apps.errorlog.models import ErrorEvent, ErrorOperation, ErrorSource
from apps.common.realtime import publish_event
from apps.sms.services.send import send_admin_template

logger = logging.getLogger(__name__)

MAX_DETAIL_CHARS = 2000


def record_error(
    *, source: str, operation: str, reason: str, detail: str = "", http_status: int | None = None, method_title: str = "",
    user: User | None = None, order_number: str = "", context: dict[str, Any] | None = None, fallback_used: bool = False,
) -> None:
    """Store a failed external call. It must never break the request that hit the failure."""
    try:
        with transaction.atomic():
            event = ErrorEvent.objects.create(
                source=source, operation=operation, reason=reason, detail=str(detail)[:MAX_DETAIL_CHARS], http_status=http_status,
                method_title=method_title, user=user, user_mobile=(user.mobile or "") if user else "", order_number=order_number,
                context=context or {}, fallback_used=fallback_used,
            )
            transaction.on_commit(lambda: _alert_admins(event))
    except Exception:  # noqa: BLE001 - logging a failure must not raise a second one
        logger.exception("Could not store error event for %s/%s", source, operation)


def _alert_admins(event: ErrorEvent) -> None:
    """SMS the staff once per source/operation per quiet window; never raises."""
    try:
        publish_event("service_error", f"{ErrorSource(event.source).label}: {ErrorOperation(event.operation).label}")
        send_admin_template(
            "error_admin", quiet_key=f"{event.source}:{event.operation}",
            source=ErrorSource(event.source).label, operation=ErrorOperation(event.operation).label,
        )
    except Exception:  # noqa: BLE001 - an alert must not break the failing request further
        logger.exception("Could not queue the admin alert for error event %s", event.pk)
