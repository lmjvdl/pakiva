import logging
from datetime import timedelta
from ipaddress import ip_address

from django.conf import settings
from django.http import HttpRequest, HttpResponse
from django.utils import timezone

from apps.auditlog.models import AdminAction

logger = logging.getLogger(__name__)

AUDITED_PREFIX = "/api/admin/"
AUDITED_METHODS = frozenset({"POST", "PUT", "PATCH", "DELETE"})


def should_audit(request: HttpRequest) -> bool:
    return request.method in AUDITED_METHODS and request.path.startswith(AUDITED_PREFIX)


def _client_ip(request: HttpRequest) -> str | None:
    value = request.META.get("REMOTE_ADDR", "")
    try:
        return str(ip_address(value))
    except ValueError:
        return None


def record_admin_action(request: HttpRequest, response: HttpResponse) -> None:
    """Store the request line, the acting user and the outcome; a failure here never breaks the request."""
    user = getattr(request, "user", None)
    authenticated = bool(user is not None and user.is_authenticated)
    try:
        AdminAction.objects.create(
            user=user if authenticated else None,
            user_label=user.get_username()[:150] if authenticated else "",
            method=request.method or "",
            path=request.path[:500],
            status_code=response.status_code,
            ip=_client_ip(request),
            user_agent=request.headers.get("User-Agent", "")[:300],
        )
    except Exception:  # noqa: BLE001 - auditing must not turn a successful admin action into an error
        logger.exception("could not record admin action")


def prune_old() -> int:
    """Delete audit rows older than the retention window."""
    cutoff = timezone.now() - timedelta(days=settings.AUDIT_LOG_RETENTION_DAYS)
    return AdminAction.objects.filter(created_at__lt=cutoff).delete()[0]
