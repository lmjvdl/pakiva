from django.db import transaction

from apps.accounts.models import User
from apps.common.exceptions import DomainError
from apps.rbac.models import Role, UserRole

ROLE_NOT_FOUND = "نقشی با این شناسه وجود ندارد."
IS_SUPERUSER = "این نام کاربری متعلق به مدیر کل است."


@transaction.atomic
def create_staff(username: str, role_slug: str, first_name: str = "", last_name: str = "") -> tuple[User, bool]:
    """Create a panel account with exactly one role; an existing account only gets its name and role changed.

    A new account cannot sign in until a password is set for it.
    """
    role = Role.objects.filter(slug=role_slug).first()
    if role is None:
        raise DomainError(ROLE_NOT_FOUND)
    user = User.objects.filter(username=username).first()
    created = user is None
    if user is None:
        user = User(username=username)
        user.set_unusable_password()
    elif user.is_superuser:
        raise DomainError(IS_SUPERUSER)
    user.first_name, user.last_name = first_name or user.first_name, last_name or user.last_name
    user.save()
    UserRole.objects.filter(user=user).exclude(role=role).delete()
    UserRole.objects.get_or_create(user=user, role=role)
    return user, created
