from rest_framework.permissions import BasePermission
from rest_framework.request import Request

from apps.rbac.services.access import user_has_permission


def has_permission(codename: str) -> type[BasePermission]:
    """Build a DRF permission class requiring the given codename."""

    class _HasPermission(BasePermission):
        def has_permission(self, request: Request, view) -> bool:
            return user_has_permission(request.user, codename)

    _HasPermission.__name__ = f"Has[{codename}]"
    return _HasPermission
