from dataclasses import dataclass

from django.db import transaction
from django.utils import timezone

from apps.accounts.models import User
from apps.common.exceptions import DomainError
from apps.common.realtime import publish_event
from apps.orders import messages
from apps.orders.models import CancellationRefundStatus, Order, OrderCancellation, OrderStatus
from apps.orders.services.status import CANCELLABLE_STATUSES, cancel_pending_order, change_status
from apps.payments.services.refund import refund_order_payment, refundable_payment
from apps.sms.services.send import send_template


@dataclass(frozen=True)
class RefundAccount:
    """The customer's own bank account a refund is sent to."""

    iban: str
    holder: str


def _own_order(user: User, number: str) -> Order:
    order = Order.objects.select_for_update().filter(user=user, number=number).first()
    if order is None:
        raise DomainError(messages.ORDER_NOT_FOUND, 404)
    return order


@transaction.atomic
def cancel_unpaid_by_customer(user: User, number: str) -> Order:
    """Drop the caller's own order that was never paid; nothing has to be refunded."""
    order = _own_order(user, number)
    if order.status != OrderStatus.PENDING_PAYMENT:
        raise DomainError(messages.CANCEL_NOT_ALLOWED)
    return cancel_pending_order(order.pk)


@transaction.atomic
def cancel_paid_by_customer(user: User, number: str, account: RefundAccount, reason: str = "") -> Order:
    """Cancel the caller's own paid order while it has not been shipped; staff then send the money to `account`."""
    order = _own_order(user, number)
    if order.status not in CANCELLABLE_STATUSES:
        raise DomainError(messages.CANCEL_NOT_ALLOWED)
    order = change_status(order, OrderStatus.CANCELLED)
    OrderCancellation.objects.filter(order=order).update(by_customer=True, reason=reason, refund_iban=account.iban, refund_holder=account.holder)
    transaction.on_commit(lambda: publish_event("cancellations_to_refund", f"سفارش {order.number} را مشتری لغو کرد و مبلغ آن باید بازگردانده شود."))
    return order


@transaction.atomic
def save_refund_account(user: User, number: str, account: RefundAccount) -> Order:
    """The customer gives (or corrects) the refund account of a cancelled order until the money is sent."""
    order = _own_order(user, number)
    updated = OrderCancellation.objects.filter(order=order, refund_status=CancellationRefundStatus.PENDING).update(
        refund_iban=account.iban, refund_holder=account.holder, updated_at=timezone.now(),
    )
    if not updated:
        raise DomainError(messages.REFUND_ACCOUNT_LOCKED)
    return order


@transaction.atomic
def register_refund(order: Order, reference: str) -> OrderCancellation:
    """Record that a cancelled order's money was returned: through its gateway when that can refund, else by bank transfer."""
    cancellation = OrderCancellation.objects.select_for_update().select_related("order__user").filter(order=order, refund_status=CancellationRefundStatus.PENDING).first()
    if cancellation is None:
        raise DomainError(messages.REFUND_NOT_PENDING)
    if not reference.strip() and refundable_payment(cancellation.order) is None:
        raise DomainError(messages.REFUND_REFERENCE_REQUIRED)
    gateway_refund = refund_order_payment(cancellation.order, cancellation.refund_amount)
    if gateway_refund is not None:
        reference = gateway_refund.tracking_code or gateway_refund.provider_id
    cancellation.refund_status, cancellation.refund_reference, cancellation.refunded_at = CancellationRefundStatus.REFUNDED, reference.strip(), timezone.now()
    cancellation.save(update_fields=["refund_status", "refund_reference", "refunded_at", "updated_at"])
    mobile = cancellation.order.user.mobile or cancellation.order.receiver_mobile
    send_template("order_refunded", mobile, order_number=cancellation.order.number, amount=cancellation.refund_amount)
    return cancellation
