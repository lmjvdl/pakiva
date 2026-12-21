from django.utils import timezone

from apps.errorlog.models import ErrorOperation
from apps.orders.models import Order
from apps.payments.models import GatewayKind, Payment, PaymentStatus
from apps.payments.services.digipay import CREDIT_PURCHASE_TYPES, DigipayGateway
from apps.payments.services.payment import log_gateway_failure
from apps.payments.services.types import GatewayError


def report_delivery(order_id: int) -> None:
    """Tell DigiPay a delivered order reached the customer; credit and BNPL purchases are only settled after this.

    Raises GatewayError so the caller can retry; every failure is also logged for the admins.
    """
    order = Order.objects.get(pk=order_id)
    payment = (
        Payment.objects.select_related("gateway")
        .filter(order=order, status=PaymentStatus.PAID, gateway__kind=GatewayKind.DIGIPAY, purchase_type__in=CREDIT_PURCHASE_TYPES)
        .first()
    )
    if payment is None:
        return
    titles = list(order.items.values_list("title", flat=True))
    try:
        DigipayGateway(payment.gateway).deliver(payment, order, int(timezone.now().timestamp() * 1000), titles)
    except GatewayError as error:
        log_gateway_failure(ErrorOperation.PAYMENT_DELIVER, payment.gateway.title, order, error)
        raise
