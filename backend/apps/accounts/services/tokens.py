import hashlib
import time

from django.conf import settings
from django.core.cache import cache
from rest_framework_simplejwt.exceptions import InvalidToken, TokenError
from rest_framework_simplejwt.serializers import TokenRefreshSerializer
from rest_framework_simplejwt.tokens import RefreshToken

from apps.accounts.models import User

_LOCK_WAIT_STEPS = 40
_LOCK_WAIT_SECONDS = 0.05


def issue_tokens(user: User) -> dict[str, str]:
    """Return a fresh access/refresh token pair."""
    refresh = RefreshToken.for_user(user)
    return {"access": str(refresh.access_token), "refresh": str(refresh)}


def _rotation_key(raw_refresh: str) -> str:
    return f"jwt:rotated:{hashlib.sha256(raw_refresh.encode()).hexdigest()}"


def rotate_refresh(raw_refresh: str) -> dict[str, str]:
    """Exchange a refresh token for a new pair and blacklist the old one.

    Parallel requests that carry the same (just rotated) token inside the grace window get the same new pair
    instead of failing, so concurrent page loads never log the user out. A Redis lock serializes the rotation.
    """
    key = _rotation_key(raw_refresh)
    lock_key = f"{key}:lock"
    locked = False
    for _ in range(_LOCK_WAIT_STEPS):
        cached = cache.get(key)
        if cached:
            return cached
        locked = cache.add(lock_key, 1, 10)
        if locked:
            break
        time.sleep(_LOCK_WAIT_SECONDS)
    try:
        cached = cache.get(key)
        if cached:
            return cached
        serializer = TokenRefreshSerializer(data={"refresh": raw_refresh})
        try:
            serializer.is_valid(raise_exception=True)
        except TokenError as error:
            raise InvalidToken(error.args[0]) from error
        pair = {"access": serializer.validated_data["access"], "refresh": serializer.validated_data["refresh"]}
        cache.set(key, pair, settings.JWT_REFRESH_GRACE_SECONDS)
        return pair
    finally:
        if locked:
            cache.delete(lock_key)


def revoke_refresh(raw_refresh: str) -> None:
    """Blacklist a refresh token (logout); an already invalid token is ignored."""
    try:
        RefreshToken(raw_refresh).blacklist()
    except TokenError:
        return
    cache.delete(_rotation_key(raw_refresh))
