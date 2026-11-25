from django.contrib.auth.models import AbstractBaseUser

from apps.rbac.selectors.permission_selectors import user_codenames


def user_has_permission(user: AbstractBaseUser, codename: str) -> bool:
    """Superusers pass everything; others need the codename via a role."""
    if not user or not user.is_authenticated or not user.is_active:
        return False
    if user.is_superuser:
        return True
    return codename in user_codenames(user)
