"""One-time WebSocket connection tickets, issued over the normal authenticated API and consumed by the
ASGI server. A browser cannot set an Authorization header on a native WebSocket, so the JWT access token
is exchanged here for a short-lived, single-use ticket passed as a query parameter instead."""
import secrets

from django.core.cache import cache

from apps.accounts.models import User

_TTL_SECONDS = 30
_PREFIX = "ws-ticket:"


def issue_ticket(user: User) -> str:
    ticket = secrets.token_urlsafe(32)
    cache.set(f"{_PREFIX}{ticket}", user.pk, _TTL_SECONDS)
    return ticket


def consume_ticket(ticket: str) -> int | None:
    """Return the user id for a valid ticket and invalidate it (one connection per ticket)."""
    key = f"{_PREFIX}{ticket}"
    user_id = cache.get(key)
    if user_id is not None:
        cache.delete(key)
    return user_id
