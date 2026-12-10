from dataclasses import dataclass, field
from datetime import datetime, timedelta

from django.utils import timezone

from apps.orders.models import Order, OrderItem, OrderStatus
from apps.returns import messages
from apps.returns.models import HOLDING_STATUSES, ReturnPolicy


@dataclass(frozen=True)
class OrderReturnState:
    """Whether (and until when) an order can still be returned, and how many units per line."""

    eligible: bool
    message: str
    deadline: datetime | None = None
    remaining: dict[int, int] = field(default_factory=dict)


def delivered_at(order: Order) -> datetime | None:
    """When the order was delivered (read from the prefetched status history)."""
    stamps = [event.created_at for event in order.events.all() if event.status == OrderStatus.DELIVERED]
    return max(stamps) if stamps else None


def held_quantity(item: OrderItem) -> int:
    """Units of the line already part of a return request that still counts."""
    return sum(row.quantity for row in item.return_items.all() if row.request.status in HOLDING_STATUSES)


def returnable_quantity(item: OrderItem) -> int:
    """Units of the line that may still be put into a new request."""
    return max(item.quantity - held_quantity(item), 0) if item.is_returnable else 0


def order_return_state(order: Order, policy: ReturnPolicy, now: datetime | None = None) -> OrderReturnState:
    """Evaluate the policy against one order. Expects `events` and `items__return_items__request` prefetched."""
    now = now or timezone.now()
    remaining = {item.pk: returnable_quantity(item) for item in order.items.all()}
    if not policy.is_enabled:
        return OrderReturnState(False, messages.RETURNS_DISABLED, remaining=remaining)
    stamp = delivered_at(order)
    if order.status != OrderStatus.DELIVERED or stamp is None:
        return OrderReturnState(False, messages.ORDER_NOT_DELIVERED, remaining=remaining)
    deadline = stamp + timedelta(days=policy.window_days)
    if now > deadline:
        return OrderReturnState(False, messages.WINDOW_EXPIRED, deadline, remaining)
    if not any(remaining.values()):
        return OrderReturnState(False, messages.NOTHING_TO_RETURN, deadline, remaining)
    return OrderReturnState(True, messages.ELIGIBLE, deadline, remaining)
