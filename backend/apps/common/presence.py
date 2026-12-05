"""Approximate count of visitors currently on the site (anonymous heartbeats, no personal data).

Visitors are stored as `id -> last seen` in a Redis sorted set; when Redis is not the cache backend
(local development and tests) a process-local dict is used instead.
"""

import threading
import time

from django.conf import settings

WINDOW_SECONDS = 150
KEY = "presence:visitors"
_local: dict[str, float] = {}
_lock = threading.Lock()


def _use_redis() -> bool:
    return "redis" in settings.CACHES["default"]["BACKEND"].lower()


def _redis():
    from django_redis import get_redis_connection

    return get_redis_connection("default")


def touch(visitor_id: str) -> None:
    """Record a heartbeat for the visitor."""
    now = time.time()
    if _use_redis():
        connection = _redis()
        connection.zadd(KEY, {visitor_id: now})
        connection.zremrangebyscore(KEY, 0, now - WINDOW_SECONDS)
        connection.expire(KEY, WINDOW_SECONDS * 2)
        return
    with _lock:
        _local[visitor_id] = now


def online_count() -> int:
    """Visitors seen within the last `WINDOW_SECONDS`."""
    threshold = time.time() - WINDOW_SECONDS
    if _use_redis():
        return int(_redis().zcount(KEY, threshold, "+inf"))
    with _lock:
        for visitor, seen in list(_local.items()):
            if seen < threshold:
                del _local[visitor]
        return len(_local)


def reset_local() -> None:
    """Clear the in-process store (tests)."""
    with _lock:
        _local.clear()
