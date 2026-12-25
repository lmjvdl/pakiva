from collections.abc import Callable

from django.contrib.auth.models import AbstractBaseUser

from apps.rbac.selectors.permission_selectors import user_codenames


def user_has_permission(user: AbstractBaseUser, codename: str) -> bool:
    """Superusers pass everything; others need the codename via a role."""
    if not user or not user.is_authenticated or not user.is_active:
        return False
    if user.is_superuser:
        return True
    return codename in user_codenames(user)


def permission_check(user: AbstractBaseUser) -> Callable[[str], bool]:
    """A `codename -> allowed` test that reads the user's permissions once, for payloads built from many sections."""
    if not user or not user.is_authenticated or not user.is_active:
        return lambda codename: False
    if user.is_superuser:
        return lambda codename: True
    granted = user_codenames(user)
    return lambda codename: codename in granted


def is_admin_staff(user: AbstractBaseUser) -> bool:
    """Superuser, or an active user holding at least one admin-panel permission through a role.

    Used to gate panel-wide features (like the realtime notification feed) that are not tied to one
    specific permission codename, so an ordinary signed-in customer's token cannot reach them.
    """
    if not user or not user.is_authenticated or not user.is_active:
        return False
    return user.is_superuser or bool(user_codenames(user))
