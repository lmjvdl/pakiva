from django.http import Http404, HttpResponseRedirect
from rest_framework import viewsets
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.views import APIView

from apps.common.responses import success_response
from apps.payments.codenames import GATEWAY_MANAGE, PAYMENT_VIEW
from apps.payments.models import Payment, PaymentGateway
from apps.payments.selectors.gateway import selectable_gateways
from apps.payments.serializers.gateway import PaymentGatewaySerializer, PaymentSerializer, SelectableGatewaySerializer
from apps.payments.services.payment import handle_callback, is_callback_token, result_url
from apps.rbac.permissions import has_permission


class PaymentCallbackView(APIView):
    """Gateway return URL: verify, settle, then redirect the browser to the storefront.

    The URL without a token is still accepted for customers who were sent to a gateway before tokens existed.
    """

    permission_classes = [AllowAny]
    authentication_classes: list = []
    throttle_classes: list = []

    def get(self, request, payment_id: int, token: str | None = None) -> HttpResponseRedirect:
        return self._settle(request, payment_id, token)

    def post(self, request, payment_id: int, token: str | None = None) -> HttpResponseRedirect:
        """Some gateways (DigiPay) return the customer with a POST body (JSON or form)."""
        return self._settle(request, payment_id, token)

    @staticmethod
    def _settle(request, payment_id: int, token: str | None) -> HttpResponseRedirect:
        if token is not None and not is_callback_token(payment_id, token):
            raise Http404
        body = request.data.dict() if hasattr(request.data, "dict") else dict(request.data) if isinstance(request.data, dict) else {}
        params = {**body, **request.query_params.dict()}
        order = handle_callback(payment_id, {key: str(value) for key, value in params.items()}, trusted=token is not None)
        response = HttpResponseRedirect(result_url(order))
        if request.method == "POST":
            response.status_code = 303  # See Other: the browser must follow with GET
        return response


class SelectableGatewaysView(APIView):
    """Gateways the customer can choose at checkout (default first); never exposes credentials."""

    permission_classes = [IsAuthenticated]

    def get(self, request) -> Response:
        return success_response(SelectableGatewaySerializer(selectable_gateways(), many=True).data)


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
