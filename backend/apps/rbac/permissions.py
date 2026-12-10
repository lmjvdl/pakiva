from rest_framework.permissions import BasePermission
from rest_framework.request import Request

from apps.rbac.services.access import is_admin_staff, user_has_permission


class IsAdminStaff(BasePermission):
    """Superuser, or any user holding at least one admin-panel permission through a role."""

    def has_permission(self, request: Request, view) -> bool:
        return is_admin_staff(request.user)


def has_permission(codename: str) -> type[BasePermission]:
    """Build a DRF permission class requiring the given codename."""

    class _HasPermission(BasePermission):
        def has_permission(self, request: Request, view) -> bool:
            return user_has_permission(request.user, codename)

    _HasPermission.__name__ = f"Has[{codename}]"
    return _HasPermission
