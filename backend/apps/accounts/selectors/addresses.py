from django.db.models import QuerySet

from apps.accounts.models import Address, User


def user_addresses(user: User) -> QuerySet[Address]:
    """Addresses owned by the user."""
    return Address.objects.filter(user=user).select_related("province", "city")
