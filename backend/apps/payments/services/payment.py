from datetime import timedelta

from django.conf import settings
from django.db import transaction
from django.utils import timezone
from django.utils.crypto import constant_time_compare, salted_hmac

from apps.common import messages
from apps.common.exceptions import DomainError
from apps.errorlog.models import ErrorOperation, ErrorReason, ErrorSource
from apps.errorlog.services.record import record_error
from apps.orders.models import Order, OrderStatus
from apps.orders.services.status import cancel_pending_order, mark_order_paid
from apps.payments.models import GatewayKind, Payment, PaymentGateway, PaymentStatus
from apps.payments.services.gateways import build_gateway
from apps.payments.services.types import GatewayError

PAYMENT_SYNC_WINDOW = timedelta(hours=6)
CALLBACK_TOKEN_CHARS = 32


def callback_token(payment_id: int) -> str:
    """Unguessable part of a payment's return URL: payment ids are sequential, so the id alone proves nothing."""
    return salted_hmac("payments.callback", str(payment_id), algorithm="sha256").hexdigest()[:CALLBACK_TOKEN_CHARS]


def is_callback_token(payment_id: int, token: str) -> bool:
    return constant_time_compare(token, callback_token(payment_id))


def callback_url(payment: Payment) -> str:
    return f"{settings.BACKEND_PUBLIC_URL.rstrip('/')}/api/payments/callback/{payment.pk}/{callback_token(payment.pk)}/"


def result_url(order: Order) -> str:
    return f"{settings.FRONTEND_URL.rstrip('/')}/payment/result?order={order.number}"


def log_gateway_failure(operation: str, gateway_title: str, order: Order, error: GatewayError) -> None:
    record_error(
        source=ErrorSource.PAYMENT, operation=operation, reason=ErrorReason.HTTP_ERROR, detail=str(error),
        method_title=gateway_title, user=order.user, order_number=order.number,
    )


def start_payment(order: Order, gateway: PaymentGateway | None) -> str:
    """Create a payment and return the gateway redirect URL. Cancels the order on failure."""
    if gateway is None:
        cancel_pending_order(order.pk)
        raise DomainError(messages.PAYMENT_GATEWAY_UNAVAILABLE, 503)
    payment = Payment.objects.create(order=order, gateway=gateway, amount=order.total)
    try:
        started = build_gateway(gateway).start(payment, callback_url(payment))
    except GatewayError as error:
        payment.status = PaymentStatus.FAILED
        payment.save(update_fields=["status", "updated_at"])
        log_gateway_failure(ErrorOperation.PAYMENT_START, gateway.title, order, error)
        cancel_pending_order(order.pk)
        raise DomainError(messages.PAYMENT_START_FAILED, 502) from None
    payment.authority = started.authority
    payment.save(update_fields=["authority", "updated_at"])
    return started.redirect_url


def _settle_order(payment: Payment) -> Order:
    """Mark the order paid; money that arrives after the order was closed is reported so staff can return it."""
    order = mark_order_paid(payment.order_id)
    if order.status == OrderStatus.CANCELLED:
        record_error(
            source=ErrorSource.PAYMENT, operation=ErrorOperation.PAYMENT_VERIFY, reason=ErrorReason.REJECTED,
            detail=f"payment {payment.ref_id} was settled after the order was cancelled; refund the customer",
            method_title=payment.gateway.title, user=order.user, order_number=order.number,
        )
    return order


@transaction.atomic
def handle_callback(payment_id: int, params: dict[str, str], *, trusted: bool = True) -> Order:
    """Verify with the gateway and settle the order (idempotent).

    An untrusted call (no callback token) can only settle a payment the gateway confirms, never fail it: otherwise anyone
    could cancel other customers' orders while they are still on the bank page.
    """
    payment = Payment.objects.select_for_update().select_related("gateway", "order").get(pk=payment_id)
    if payment.status != PaymentStatus.PENDING:
        return payment.order
    try:
        result = build_gateway(payment.gateway).verify(payment, params)
    except GatewayError as error:
        log_gateway_failure(ErrorOperation.PAYMENT_VERIFY, payment.gateway.title, payment.order, error)
        return payment.order
    if result.ok:
        payment.status, payment.ref_id, payment.card_pan = PaymentStatus.PAID, result.ref_id, result.card_pan
        payment.purchase_type = result.purchase_type
        payment.paid_at = timezone.now()
        payment.save()
        return _settle_order(payment)
    if result.pending or not trusted:
        return payment.order
    payment.status = PaymentStatus.FAILED
    payment.save(update_fields=["status", "updated_at"])
    return cancel_pending_order(payment.order_id)


def sync_pending_payments() -> int:
    """Ask SalamPay about recent open payments, for customers who paid but never came back. Returns how many were settled."""
    since = timezone.now() - PAYMENT_SYNC_WINDOW
    open_payments = Payment.objects.filter(status=PaymentStatus.PENDING, gateway__kind=GatewayKind.SALAMPAY, created_at__gte=since).exclude(authority="")
    payment_ids = list(open_payments.values_list("pk", flat=True))
    for payment_id in payment_ids:
        handle_callback(payment_id, {})
    return Payment.objects.filter(pk__in=payment_ids, status=PaymentStatus.PAID).count()
