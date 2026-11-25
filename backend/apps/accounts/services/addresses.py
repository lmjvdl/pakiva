from django.db import transaction

from apps.accounts.models import Address, User


@transaction.atomic
def save_address(user: User, instance: Address | None, data: dict) -> Address:
    """Create or update an address, keeping exactly one default per user."""
    address = instance or Address(user=user)
    for field, value in data.items():
        setattr(address, field, value)
    is_first = not instance and not Address.objects.filter(user=user).exists()
    if is_first:
        address.is_default = True
    if address.is_default:
        Address.objects.filter(user=user, is_default=True).exclude(pk=address.pk).update(is_default=False)
    address.save()
    return address
