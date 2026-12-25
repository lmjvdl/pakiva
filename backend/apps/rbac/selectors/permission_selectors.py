from django.contrib.auth import get_user_model
from django.contrib.auth.models import AbstractBaseUser
from django.db.models import Q, QuerySet

from apps.permissions.models import Permission


def user_codenames(user: AbstractBaseUser) -> set[str]:
    """Return every permission codename granted to the user through roles."""
    return set(
        Permission.objects.filter(roles__user_roles__user=user).values_list("codename", flat=True)
    )


def staff_with_permission(codename: str) -> QuerySet[AbstractBaseUser]:
    """Active superusers and staff whose role grants the codename."""
    granted = Q(is_superuser=True) | Q(user_roles__role__permissions__codename=codename)
    return get_user_model().objects.filter(granted, is_active=True).distinct().order_by("pk")
