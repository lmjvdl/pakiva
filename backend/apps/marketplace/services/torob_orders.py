from datetime import UTC, datetime
from typing import Any

from django.db.models import Q, QuerySet

from apps.marketplace.services.torob_items import torob_page_url
from apps.orders.models import Order, OrderStatus
from apps.payments.models import PaymentStatus

COMPLETED = "completed"
CANCELLED = "cancelled"


def tracked_orders(after: datetime) -> QuerySet[Order]:
    """Paid-at-some-point orders that came from Torob, oldest payment first. Unpaid orders are not shared."""
    return (
        Order.objects.filter(~Q(torob_clid=""), paid_at__gt=after)
        .select_related("user")
        .prefetch_related("items__product", "payments__gateway")
        .order_by("paid_at", "id")
    )


def _iso(value: datetime) -> str:
    return value.astimezone(UTC).isoformat(timespec="microseconds").replace("+00:00", "Z")


def _psp(order: Order) -> str | None:
    paid = next((p for p in order.payments.all() if p.status == PaymentStatus.PAID), None)
    return paid.gateway.kind if paid else None


def build_torob_order(order: Order) -> dict[str, Any]:
    """One order in Torob Order Tracking API v1 shape (Toman integers, UTC timestamps)."""
    products = [
        {"product_url": torob_page_url(item.product.slug, item.variant_id), "product_price": item.unit_price, "quantity": item.quantity}
        for item in order.items.all()
        if item.product is not None
    ]
    data: dict[str, Any] = {
        "purchase_timestamp": _iso(order.paid_at),
        "last_updated_timestamp": _iso(max(order.updated_at, order.paid_at)),
        "torob_clid": order.torob_clid,
        "status": CANCELLED if order.status == OrderStatus.CANCELLED else COMPLETED,
        "order_value": max(0, order.items_total - order.discount_amount),
        "shipping_amount": order.shipping_cost,
        "products": products,
    }
    psp = _psp(order)
    if psp:
        data["psp"] = psp
    if order.user.mobile:
        data["phone_number"] = order.user.mobile
    return data
