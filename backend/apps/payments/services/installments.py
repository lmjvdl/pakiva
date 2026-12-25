import math
from dataclasses import dataclass

from apps.payments.models import PaymentGateway
from apps.payments.services.fee import gateway_fee


@dataclass(frozen=True)
class InstallmentOffer:
    """What buying on credit through one gateway looks like for a price (integer Toman)."""

    gateway: str
    kind: str
    icon: str
    down_payment: int
    monthly: int
    months: int
    total: int


def installment_offer(gateway: PaymentGateway, price: int) -> InstallmentOffer | None:
    """Split the price plus the gateway's commission into a down payment and equal monthly installments.

    Amounts are rounded up, so the parts always cover the total; None when the gateway sells no installments.
    """
    months = gateway.installment_months
    if months < 1 or price <= 0:
        return None
    total = price + gateway_fee(gateway, price)
    down_payment = math.ceil(total * gateway.installment_down_percent / 100)
    return InstallmentOffer(gateway.title, gateway.kind, gateway.icon.url if gateway.icon else "", down_payment, math.ceil((total - down_payment) / months), months, total)
