from rest_framework.permissions import BasePermission
from rest_framework.request import Request

from apps.rbac.services.access import is_admin_staff, permission_check, user_has_permission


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


def has_any_permission(*codenames: str) -> type[BasePermission]:
    """Build a DRF permission class satisfied by any one of the given codenames (e.g. pick-lists shared by sections)."""

    class _HasAnyPermission(BasePermission):
        def has_permission(self, request: Request, view) -> bool:
            allowed = permission_check(request.user)
            return any(allowed(codename) for codename in codenames)

    _HasAnyPermission.__name__ = f"HasAny[{', '.join(codenames)}]"
    return _HasAnyPermission
