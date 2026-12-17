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
        return self._settle(request, payment_id)

    def post(self, request, payment_id: int) -> HttpResponseRedirect:
        """Some gateways (DigiPay) return the customer with a POST body (JSON or form)."""
        return self._settle(request, payment_id)

    @staticmethod
    def _settle(request, payment_id: int) -> HttpResponseRedirect:
        body = request.data.dict() if hasattr(request.data, "dict") else dict(request.data) if isinstance(request.data, dict) else {}
        params = {**body, **request.query_params.dict()}
        order = handle_callback(payment_id, {key: str(value) for key, value in params.items()})
        response = HttpResponseRedirect(result_url(order))
        if request.method == "POST":
            response.status_code = 303  # See Other: the browser must follow with GET
        return response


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
