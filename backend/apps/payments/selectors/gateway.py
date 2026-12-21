import re

from django.conf import settings

from apps.accounts.models import User
from apps.payments.models import GatewayKind, PaymentGateway


def test_mobile_list(value: str) -> set[str]:
    """Mobiles listed in a gateway's `test_mobiles` (comma, space or line separated)."""
    return {item for item in re.split(r"[\s,;]+", value) if item}


def active_gateway(user: User | None = None) -> PaymentGateway | None:
    """Gateway to pay with.

    The fake gateway is only used when explicitly allowed (development), or in production for the
    mobiles listed on its `test_mobiles`, so real customers can never settle an order without paying.
    """
    queryset = PaymentGateway.objects.filter(is_active=True)
    if settings.PAYMENTS_ALLOW_FAKE:
        return queryset.filter(is_default=True).first() or queryset.first()
    mobile = getattr(user, "mobile", "") if user is not None else ""
    if mobile:
        for gateway in queryset.filter(kind=GatewayKind.FAKE).exclude(test_mobiles=""):
            if mobile in test_mobile_list(gateway.test_mobiles):
                return gateway
    real = queryset.exclude(kind=GatewayKind.FAKE)
    return real.filter(is_default=True).first() or real.first()
