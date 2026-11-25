from django.conf import settings

from apps.payments.models import GatewayKind, PaymentGateway


def active_gateway() -> PaymentGateway | None:
    """Default active gateway (the fake one only when explicitly allowed)."""
    queryset = PaymentGateway.objects.filter(is_active=True)
    if not settings.PAYMENTS_ALLOW_FAKE:
        queryset = queryset.exclude(kind=GatewayKind.FAKE)
    return queryset.filter(is_default=True).first() or queryset.first()
