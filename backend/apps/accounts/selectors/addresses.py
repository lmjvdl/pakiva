from django.db.models import Exists, OuterRef, QuerySet

from apps.accounts.models import Address, User
from apps.orders.models import Order, OrderStatus

FINISHED_STATUSES = (OrderStatus.DELIVERED, OrderStatus.CANCELLED)


def user_addresses(user: User) -> QuerySet[Address]:
    """Addresses owned by the user, flagged when an unfinished order still uses them."""
    active = Order.objects.filter(address=OuterRef("pk")).exclude(status__in=FINISHED_STATUSES)
    return Address.objects.filter(user=user).select_related("province", "city").annotate(has_active_order=Exists(active))
