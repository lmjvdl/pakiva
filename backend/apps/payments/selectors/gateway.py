import re

from django.conf import settings
from django.db.models import QuerySet

from apps.accounts.models import User
from apps.payments.models import GatewayKind, PaymentGateway


def test_mobile_list(value: str) -> set[str]:
    """Mobiles listed in a gateway's `test_mobiles` (comma, space or line separated)."""
    return {item for item in re.split(r"[\s,;]+", value) if item}


def usable_gateways() -> QuerySet[PaymentGateway]:
    """Active gateways that can take a payment: SalamPay is left out until its key is entered on the gateway."""
    return PaymentGateway.objects.filter(is_active=True).exclude(kind=GatewayKind.SALAMPAY, merchant_id="")


def selectable_gateways() -> list[PaymentGateway]:
    """Real gateways a customer can pick at checkout, the default one first."""
    return list(usable_gateways().exclude(kind=GatewayKind.FAKE).order_by("-is_default", "pk"))


def active_gateway(user: User | None = None, gateway_id: int | None = None) -> PaymentGateway | None:
    """Gateway to pay with.

    A customer's explicit choice wins when it is one of the selectable real gateways; otherwise the default applies.

    The fake gateway is only used when explicitly allowed (development), or in production for the
    mobiles listed on its `test_mobiles`, so real customers can never settle an order without paying.
    """
    queryset = usable_gateways()
    if gateway_id is not None:
        chosen = queryset.exclude(kind=GatewayKind.FAKE).filter(pk=gateway_id).first()
        if chosen is not None:
            return chosen
    if settings.PAYMENTS_ALLOW_FAKE:
        return queryset.filter(is_default=True).first() or queryset.first()
    mobile = getattr(user, "mobile", "") if user is not None else ""
    if mobile:
        for gateway in queryset.filter(kind=GatewayKind.FAKE).exclude(test_mobiles=""):
            if mobile in test_mobile_list(gateway.test_mobiles):
                return gateway
    real = queryset.exclude(kind=GatewayKind.FAKE)
    return real.filter(is_default=True).first() or real.first()


def checkout_gateways(user: User) -> list[PaymentGateway]:
    """Gateways to choose from at checkout: the one used by default for this user (it may be the test gateway), then the other real ones."""
    default = active_gateway(user)
    if default is None:
        return []
    return [default, *(gateway for gateway in selectable_gateways() if gateway.pk != default.pk)]


def installment_gateways() -> list[PaymentGateway]:
    """Gateways that sell on installments and can take a payment now."""
    return [gateway for gateway in selectable_gateways() if gateway.installment_months > 0]
