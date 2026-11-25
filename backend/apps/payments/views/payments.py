from django.http import HttpResponseRedirect
from rest_framework import viewsets
from rest_framework.permissions import AllowAny
from rest_framework.views import APIView

from apps.payments.codenames import GATEWAY_MANAGE, PAYMENT_VIEW
from apps.payments.models import Payment, PaymentGateway
from apps.payments.serializers.gateway import PaymentGatewaySerializer, PaymentSerializer
from apps.payments.services.payment import handle_callback, result_url
from apps.rbac.permissions import has_permission


class PaymentCallbackView(APIView):
    """Gateway return URL: verify, settle, then redirect the browser to the storefront."""

    permission_classes = [AllowAny]
    authentication_classes: list = []
    throttle_classes: list = []

    def get(self, request, payment_id: int) -> HttpResponseRedirect:
        order = handle_callback(payment_id, {k: str(v) for k, v in request.query_params.items()})
        return HttpResponseRedirect(result_url(order))


class PaymentGatewayViewSet(viewsets.ModelViewSet):
    """Admin CRUD for payment gateways."""

    queryset = PaymentGateway.objects.all()
    serializer_class = PaymentGatewaySerializer
    permission_classes = [has_permission(GATEWAY_MANAGE)]
    pagination_class = None


class PaymentAdminViewSet(viewsets.ReadOnlyModelViewSet):
    """Admin payment list."""

    queryset = Payment.objects.select_related("order", "gateway")
    serializer_class = PaymentSerializer
    permission_classes = [has_permission(PAYMENT_VIEW)]
    filterset_fields = ("status", "gateway")
    search_fields = ("order__number", "authority", "ref_id")
