from datetime import timedelta

from django.conf import settings
from django.db import transaction
from django.db.models import F
from django.db.models.functions import Greatest
from django.utils import timezone

from apps.accounting.posting.sales import post_order_cancelled, post_order_paid
from apps.cart.services.cart import clear as clear_cart
from apps.common.realtime import publish_event
from apps.catalog.models import Product
from apps.common import messages
from apps.common.exceptions import DomainError
from apps.inventory.models import MovementKind
from apps.inventory.services.stock import change_stock, is_existing_unit, sms_admins_after_sale
from apps.inventory.services.units import release_order_units
from apps.marketing.services.discount import release as release_discount
from apps.orders.models import Order, OrderCancellation, OrderStatus, OrderStatusEvent
from apps.shipping.services.dispatch import schedule_parcel_registration
from apps.sms.services.send import send_admin_template, send_template

PICKUP_TRANSITIONS: dict[str, set[str]] = {
    OrderStatus.PAID: {OrderStatus.DELIVERED, OrderStatus.CANCELLED},
}

ALLOWED_TRANSITIONS: dict[str, set[str]] = {
    OrderStatus.PAID: {OrderStatus.PROCESSING, OrderStatus.PACKING, OrderStatus.SHIPPED, OrderStatus.CANCELLED},
    OrderStatus.PROCESSING: {OrderStatus.PACKING, OrderStatus.SHIPPED, OrderStatus.CANCELLED},
    OrderStatus.PACKING: {OrderStatus.SHIPPED, OrderStatus.CANCELLED},
    OrderStatus.SHIPPED: {OrderStatus.DELIVERED},
}


# A paid order can be called off until it is handed to the carrier.
CANCELLABLE_STATUSES = frozenset(status for status, targets in ALLOWED_TRANSITIONS.items() if OrderStatus.CANCELLED in targets)


def record_status(order: Order) -> None:
    """Append the order's current status to its history."""
    OrderStatusEvent.objects.create(order=order, status=order.status)


def _release_reservations(order: Order) -> None:
    """A cancelled order gives back its stock and its discount code use."""
    _restock(order)
    release_order_units(order.pk)
    release_discount(order.number)


def _restock(order: Order) -> None:
    """Return reserved units; lines whose unit no longer exists are skipped (the product total is derived)."""
    for item in order.items.all():
        if is_existing_unit(item.product_id, item.variant_id, item.variant_label):
            change_stock(product_id=item.product_id, variant_id=item.variant_id, delta=item.quantity, kind=MovementKind.ORDER_RELEASE, reference=order.number)


def _reduce_sold_counts(order: Order) -> None:
    """A cancelled paid order never reached the customer, so its units stop counting as sold (never below zero)."""
    for item in order.items.all():
        if item.product_id:
            Product.objects.filter(pk=item.product_id).update(sold_count=Greatest(F("sold_count") - item.quantity, 0))


def _undo_paid_order(order: Order) -> None:
    """Take a cancelled paid order out of stock, sales counters and the books, and open the refund owed to its customer."""
    _release_reservations(order)
    _reduce_sold_counts(order)
    post_order_cancelled(order.pk)
    OrderCancellation.objects.create(order=order, refund_amount=order.total)


@transaction.atomic
def mark_order_paid(order_id: int) -> Order:
    """Idempotently mark an order paid, update sales counters, clear the cart, notify."""
    order = Order.objects.select_for_update().get(pk=order_id)
    if order.status != OrderStatus.PENDING_PAYMENT:
        return order
    order.status, order.paid_at = OrderStatus.PAID, timezone.now()
    order.save(update_fields=["status", "paid_at", "updated_at"])
    record_status(order)
    if not order.shipping_is_pickup:
        order.status = OrderStatus.PROCESSING
        order.save(update_fields=["status", "updated_at"])
        record_status(order)
    post_order_paid(order.pk)
    for item in order.items.all():
        if item.product_id:
            Product.objects.filter(pk=item.product_id).update(sold_count=F("sold_count") + item.quantity)
            sms_admins_after_sale(item.product_id, item.quantity)
    clear_cart(order.user)
    send_template("order_paid", order.receiver_mobile, order_number=order.number, total=order.total)
    send_admin_template("order_paid_admin", order_number=order.number, total=order.total)
    schedule_parcel_registration(order)
    publish_event("orders_to_process", f"سفارش {order.number} پرداخت شد و در انتظار پردازش است.")
    return order


@transaction.atomic
def cancel_pending_order(order_id: int) -> Order:
    """Cancel an unpaid order and release reserved stock (idempotent)."""
    order = Order.objects.select_for_update().get(pk=order_id)
    if order.status == OrderStatus.PENDING_PAYMENT:
        _release_reservations(order)
        order.status = OrderStatus.CANCELLED
        order.save(update_fields=["status", "updated_at"])
        record_status(order)
    return order


def _schedule_delivery_report(order: Order) -> None:
    """Queue the delivery notice for credit gateways once the status change commits."""
    from celery_tasks.payments import report_delivery

    transaction.on_commit(lambda: report_delivery.delay(order.pk))


def _carrier_tracking_number(order: Order) -> str:
    """The tracking number the carrier gave the registered parcel, when there is one."""
    shipment = getattr(order, "shipment", None)
    return shipment.tracking_number if shipment else ""


def _sms_shipped(order: Order) -> None:
    """Tell the customer the parcel is with the carrier, with a link that opens its tracking."""
    if not order.tracking_code:
        return
    link = f"{settings.FRONTEND_URL.rstrip('/')}/track/{order.tracking_code}"
    send_template("order_shipped", order.receiver_mobile, order_number=order.number, tracking_code=order.tracking_code, link=link)


@transaction.atomic
def change_status(order: Order, new_status: str, tracking_code: str | None = None) -> Order:
    """Admin status change following the allowed transitions."""
    order = Order.objects.select_for_update().get(pk=order.pk)
    status_changed = False
    if new_status != order.status:
        transitions = PICKUP_TRANSITIONS if order.shipping_is_pickup else ALLOWED_TRANSITIONS
        if new_status not in transitions.get(order.status, set()):
            raise DomainError(messages.INVALID_TRANSITION)
        if new_status == OrderStatus.CANCELLED:
            _undo_paid_order(order)
        order.status = new_status
        status_changed = True
    if tracking_code is not None and tracking_code != order.tracking_code:
        if not (status_changed and new_status == OrderStatus.SHIPPED):
            raise DomainError(messages.TRACKING_CODE_ONLY_WHEN_SHIPPING)
        order.tracking_code = tracking_code
    if status_changed and new_status == OrderStatus.SHIPPED and not order.tracking_code:
        order.tracking_code = _carrier_tracking_number(order)
    order.save()
    if status_changed:
        record_status(order)
    if new_status == OrderStatus.SHIPPED and status_changed:
        _sms_shipped(order)
    if new_status == OrderStatus.DELIVERED and status_changed:
        _schedule_delivery_report(order)
    return order


def expire_pending_orders() -> int:
    """Cancel pending orders past the expiry window. Returns how many were cancelled."""
    cutoff = timezone.now() - timedelta(minutes=settings.ORDER_PENDING_EXPIRE_MINUTES)
    ids = list(Order.objects.filter(status=OrderStatus.PENDING_PAYMENT, created_at__lt=cutoff).values_list("pk", flat=True))
    for order_id in ids:
        cancel_pending_order(order_id)
    return len(ids)


def cancel_abandoned_orders(user) -> None:
    """A customer starting a new checkout supersedes their earlier unpaid orders (e.g. they left the gateway), freeing the reserved stock."""
    for order_id in list(Order.objects.filter(user=user, status=OrderStatus.PENDING_PAYMENT).values_list("pk", flat=True)):
        cancel_pending_order(order_id)
