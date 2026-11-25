from django.contrib.auth.models import AbstractBaseUser

from apps.permissions.models import Permission


def user_codenames(user: AbstractBaseUser) -> set[str]:
    """Return every permission codename granted to the user through roles."""
    return set(
        Permission.objects.filter(roles__user_roles__user=user).values_list("codename", flat=True)
    )
