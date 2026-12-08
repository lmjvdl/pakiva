import logging
from typing import Any

from django.db import transaction

from apps.accounts.models import User
from apps.errorlog.models import ErrorEvent

logger = logging.getLogger(__name__)

MAX_DETAIL_CHARS = 2000


def record_error(
    *, source: str, operation: str, reason: str, detail: str = "", http_status: int | None = None, method_title: str = "",
    user: User | None = None, order_number: str = "", context: dict[str, Any] | None = None, fallback_used: bool = False,
) -> None:
    """Store a failed external call. It must never break the request that hit the failure."""
    try:
        with transaction.atomic():
            ErrorEvent.objects.create(
                source=source, operation=operation, reason=reason, detail=str(detail)[:MAX_DETAIL_CHARS], http_status=http_status,
                method_title=method_title, user=user, user_mobile=(user.mobile or "") if user else "", order_number=order_number,
                context=context or {}, fallback_used=fallback_used,
            )
    except Exception:  # noqa: BLE001 - logging a failure must not raise a second one
        logger.exception("Could not store error event for %s/%s", source, operation)
