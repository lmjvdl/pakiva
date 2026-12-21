from django.conf import settings
from django.db import transaction
from django.utils import timezone

from apps.common import messages
from apps.common.exceptions import DomainError
from apps.errorlog.models import ErrorOperation, ErrorReason, ErrorSource
from apps.errorlog.services.record import record_error
from apps.orders.models import Order
from apps.orders.services.status import cancel_pending_order, mark_order_paid
from apps.payments.models import Payment, PaymentStatus
from apps.payments.selectors.gateway import active_gateway
from apps.payments.services.gateways import build_gateway
from apps.payments.services.types import GatewayError


def callback_url(payment: Payment) -> str:
    return f"{settings.BACKEND_PUBLIC_URL.rstrip('/')}/api/payments/callback/{payment.pk}/"


def result_url(order: Order) -> str:
    return f"{settings.FRONTEND_URL.rstrip('/')}/payment/result?order={order.number}"


def log_gateway_failure(operation: str, gateway_title: str, order: Order, error: GatewayError) -> None:
    record_error(
        source=ErrorSource.PAYMENT, operation=operation, reason=ErrorReason.HTTP_ERROR, detail=str(error),
        method_title=gateway_title, user=order.user, order_number=order.number,
    )


def start_payment(order: Order, gateway_id: int | None = None) -> str:
    """Create a payment and return the gateway redirect URL. Cancels the order on failure."""
    gateway = active_gateway(order.user, gateway_id)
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


@transaction.atomic
def handle_callback(payment_id: int, params: dict[str, str]) -> Order:
    """Verify with the gateway and settle the order (idempotent)."""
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
        return mark_order_paid(payment.order_id)
    payment.status = PaymentStatus.FAILED
    payment.save(update_fields=["status", "updated_at"])
    return cancel_pending_order(payment.order_id)
