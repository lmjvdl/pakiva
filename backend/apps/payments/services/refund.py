from uuid import uuid4

from apps.common import messages
from apps.common.exceptions import DomainError
from apps.errorlog.models import ErrorOperation, ErrorReason, ErrorSource
from apps.errorlog.services.record import record_error
from apps.orders.models import Order
from apps.payments.models import GatewayKind, Payment, PaymentRefund, PaymentStatus, RefundStatus
from apps.payments.services.digipay import REFUNDABLE_PURCHASE_TYPES, DigipayGateway
from apps.payments.services.payment import log_gateway_failure
from apps.payments.services.types import GatewayError, GatewayRejected, RefundOutcome


def refundable_payment(order: Order) -> Payment | None:
    """The paid DigiPay payment the order's money can be sent back through, if any."""
    return (
        Payment.objects.select_related("gateway")
        .filter(order=order, status=PaymentStatus.PAID, gateway__kind=GatewayKind.DIGIPAY, purchase_type__in=REFUNDABLE_PURCHASE_TYPES)
        .first()
    )


def refund_order_payment(order: Order, amount: int) -> PaymentRefund | None:
    """Return `amount` Toman to the customer through the gateway that took the payment.

    None when the order was not paid through a refundable gateway payment (the shop refunds by hand then).
    A refusal raises DomainError; a failure with an unknown outcome keeps the refund pending for `sync_refund`.
    """
    payment = refundable_payment(order)
    if payment is None or amount <= 0:
        return None
    refund = PaymentRefund.objects.create(payment=payment, provider_id=f"refund-{payment.pk}-{uuid4().hex[:16]}", amount=amount)
    try:
        refund.tracking_code = DigipayGateway(payment.gateway).refund(payment, refund.provider_id, amount)
    except GatewayRejected as error:
        log_gateway_failure(ErrorOperation.PAYMENT_REFUND, payment.gateway.title, order, error)
        raise DomainError(messages.PAYMENT_REFUND_REJECTED, 502) from None
    except GatewayError as error:
        log_gateway_failure(ErrorOperation.PAYMENT_REFUND, payment.gateway.title, order, error)
    refund.save(update_fields=["tracking_code", "updated_at"])
    return refund


def sync_refund(refund: PaymentRefund) -> PaymentRefund:
    """Ask the gateway for the final state of a pending refund and store it."""
    payment = refund.payment
    try:
        outcome = DigipayGateway(payment.gateway).refund_status(payment, refund.provider_id)
    except GatewayError as error:
        log_gateway_failure(ErrorOperation.PAYMENT_REFUND, payment.gateway.title, payment.order, error)
        return refund
    if outcome == RefundOutcome.SUCCESS:
        refund.status = RefundStatus.SUCCESS
    elif outcome == RefundOutcome.FAILED:
        refund.status, refund.failure_reason = RefundStatus.FAILED, "gateway reported the refund as failed"
        record_error(
            source=ErrorSource.PAYMENT, operation=ErrorOperation.PAYMENT_REFUND, reason=ErrorReason.REJECTED, detail=refund.failure_reason,
            method_title=payment.gateway.title, user=payment.order.user, order_number=payment.order.number,
        )
    else:
        return refund
    refund.save(update_fields=["status", "failure_reason", "updated_at"])
    return refund


def sync_pending_refunds() -> int:
    """Settle every pending refund the gateway has finished. Returns how many were still pending."""
    pending = PaymentRefund.objects.select_related("payment__gateway", "payment__order__user").filter(status=RefundStatus.PENDING)
    return sum(1 for refund in pending if sync_refund(refund).status == RefundStatus.PENDING)
