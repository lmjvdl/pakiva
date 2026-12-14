from apps.accounting.models import Party, PartyKind
from apps.accounts.models import User
from apps.inventory.models import Supplier


def party_for_user(user: User) -> Party:
    """The customer detail account of a registered user (created on first use)."""
    party, _ = Party.objects.get_or_create(
        user=user, defaults={"name": user.get_full_name() or user.username, "kind": PartyKind.CUSTOMER, "mobile": getattr(user, "mobile", "") or ""},
    )
    return party


def party_for_supplier(supplier: Supplier) -> Party:
    """The supplier detail account of a vendor (created on first use)."""
    party, _ = Party.objects.get_or_create(
        supplier=supplier, defaults={"name": supplier.name, "kind": PartyKind.SUPPLIER, "mobile": supplier.phone},
    )
    return party
