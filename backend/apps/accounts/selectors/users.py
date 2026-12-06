from datetime import timedelta

from django.db.models import Count, Max, Q, QuerySet, Sum
from django.db.models.functions import Coalesce
from django.utils import timezone

from apps.accounts.models import User
from apps.orders.models import OrderStatus

NEW_USER_DAYS = 30
PURCHASED_STATUSES = (OrderStatus.PAID, OrderStatus.PROCESSING, OrderStatus.PACKING, OrderStatus.SHIPPED, OrderStatus.DELIVERED)
PURCHASED = Q(orders__status__in=PURCHASED_STATUSES)


def users_with_stats() -> QuerySet[User]:
    """Users annotated with what they actually bought (unpaid and cancelled orders do not count)."""
    return User.objects.annotate(
        orders_count=Count("orders", filter=PURCHASED),
        total_spent=Coalesce(Sum("orders__total", filter=PURCHASED), 0),
        last_order_at=Max("orders__created_at", filter=PURCHASED),
    ).order_by("-date_joined")


def user_summary() -> dict[str, int]:
    """Headline numbers for the users page."""
    since = timezone.now() - timedelta(days=NEW_USER_DAYS)
    summary = User.objects.aggregate(
        total=Count("pk"),
        active=Count("pk", filter=Q(is_active=True)),
        inactive=Count("pk", filter=Q(is_active=False)),
        new=Count("pk", filter=Q(date_joined__gte=since)),
    )
    summary["buyers"] = User.objects.filter(PURCHASED).distinct().count()
    return summary
