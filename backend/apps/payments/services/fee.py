import math
from decimal import Decimal

from apps.payments.models import PaymentGateway


def gateway_fee(gateway: PaymentGateway | None, goods_amount: int) -> int:
    """Toman commission the customer carries when paying with `gateway`, as a share of the goods price (rounded up)."""
    if gateway is None or gateway.fee_percent <= 0 or goods_amount <= 0:
        return 0
    return math.ceil(Decimal(goods_amount) * gateway.fee_percent / 100)
