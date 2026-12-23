from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.models import User
from apps.common import messages
from apps.common.iban import RefundAccountSerializer
from apps.common.responses import success_response
from apps.orders import messages as order_messages
from apps.orders.codenames import ORDER_MANAGE, ORDER_VIEW
from apps.orders.models import Order, OrderStatus
from apps.orders.serializers.order import (
    AddressChoiceSerializer, AdminOrderSerializer, AdminOrderUpdateSerializer, CancelPaidOrderSerializer, OrderSerializer, RegisterRefundSerializer,
)
from apps.orders.services.cancellation import RefundAccount, cancel_paid_by_customer, cancel_unpaid_by_customer, register_refund, save_refund_account
from apps.orders.services.checkout import CheckoutQuote, create_order, quote_checkout
from apps.orders.services.torob_clid import clean_torob_clid
from apps.orders.services.status import change_status
from apps.payments.selectors.gateway import active_gateway, checkout_gateways
from apps.payments.serializers.gateway import SelectableGatewaySerializer
from apps.payments.services.payment import start_payment
from apps.shipping.messages import SHIPPING_TEMPORARILY_UNAVAILABLE
from apps.rbac.mixins import PermissionByActionMixin
from apps.rbac.permissions import has_permission
from apps.returns.models import ReturnPolicy

ORDER_PREFETCH = ("items__product__images", "items__return_items__request", "events", "return_requests")


class CheckoutQuoteView(APIView):
    """Totals including the shipping cost fetched for the chosen address."""

    permission_classes = [IsAuthenticated]

    def post(self, request: Request) -> Response:
        serializer = AddressChoiceSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        quote = quote_checkout(request.user, data["address_id"], data.get("shipping_provider_id"), data.get("discount_code", ""), active_gateway(request.user, data.get("gateway_id")))
        return success_response({
            "gateway_fee": quote.gateway_fee, "discount_code": quote.discount_code, "discount_amount": quote.discount_amount,
            "items_total": quote.cart["items_total"], "insurance_total": quote.cart["insurance_total"],
            "shipping_cost": quote.shipping.amount if quote.shipping else None,
            "shipping_provider": quote.shipping.provider if quote.shipping else None,
            "shipping_provider_id": quote.shipping.provider_id if quote.shipping else None,
            "shipping_pay_on_delivery": bool(quote.shipping and quote.shipping.pay_on_delivery),
            "pickup": quote.pickup,
            "gateways": self._gateways(request.user, quote),
            "total": quote.total,
            "shipping_needs_coordination": bool(quote.shipping and quote.shipping.needs_coordination),
            "shipping_options": [
                {"id": o.provider_id, "title": o.provider, "amount": o.amount, "pay_on_delivery": o.pay_on_delivery, "needs_coordination": o.needs_coordination, "note": o.note}
                for o in quote.options
            ],
            "shipping_unavailable": quote.shipping is None,
            "shipping_message": SHIPPING_TEMPORARILY_UNAVAILABLE if quote.shipping is None else (quote.shipping.note or None),
        })

    @staticmethod
    def _gateways(user: User, quote: CheckoutQuote) -> list[dict[str, object]]:
        """Every payment method with its commission and final amount for this order (default first)."""
        priced = ((gateway, quote.with_gateway(gateway)) for gateway in checkout_gateways(user))
        return [{**SelectableGatewaySerializer(gateway).data, "fee": option.gateway_fee, "total": option.total} for gateway, option in priced]


class CheckoutView(APIView):
    """Create the order and return the payment gateway URL."""

    permission_classes = [IsAuthenticated]

    def post(self, request: Request) -> Response:
        serializer = AddressChoiceSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        gateway = active_gateway(request.user, data.get("gateway_id"))
        order = create_order(request.user, data["address_id"], data.get("shipping_provider_id"), data.get("discount_code", ""), data["pickup_confirmed"], clean_torob_clid(request.headers.get("X-Torob-Clid", "")), gateway)
        payment_url = start_payment(order, gateway)
        return success_response({"order_number": order.number, "payment_url": payment_url}, "در حال انتقال به درگاه پرداخت...", status.HTTP_201_CREATED)


class MyOrderViewSet(viewsets.ReadOnlyModelViewSet):
    """The current user's orders."""

    serializer_class = OrderSerializer
    permission_classes = [IsAuthenticated]
    lookup_field = "number"

    def get_queryset(self):
        return Order.objects.filter(user=self.request.user).select_related("cancellation").prefetch_related(*ORDER_PREFETCH)

    def get_serializer_context(self) -> dict:
        return {**super().get_serializer_context(), "return_policy": ReturnPolicy.load()}

    def _detail(self, number: str, message: str) -> Response:
        return success_response(self.get_serializer(self.get_queryset().get(number=number)).data, message)

    @action(detail=True, methods=["post"])
    def cancel(self, request: Request, number: str = "") -> Response:
        """Call the order off before it is shipped; a paid one needs the refund account."""
        if self.get_object().status == OrderStatus.PENDING_PAYMENT:
            cancel_unpaid_by_customer(request.user, number)
            return self._detail(number, order_messages.CANCELLED_UNPAID)
        serializer = CancelPaidOrderSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        cancel_paid_by_customer(request.user, number, RefundAccount(data["refund_iban"], data["refund_holder"]), data["reason"])
        return self._detail(number, order_messages.CANCELLED_REFUND_PENDING)

    @action(detail=True, methods=["patch"], url_path="refund-account")
    def refund_account(self, request: Request, number: str = "") -> Response:
        """Give or correct the account a cancelled order is refunded to."""
        serializer = RefundAccountSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        save_refund_account(request.user, number, RefundAccount(data["refund_iban"], data["refund_holder"]))
        return self._detail(number, order_messages.REFUND_ACCOUNT_SAVED)


class AdminOrderViewSet(PermissionByActionMixin, viewsets.ReadOnlyModelViewSet):
    """Admin order list/detail and status changes."""

    serializer_class = AdminOrderSerializer
    permission_classes = [has_permission(ORDER_VIEW)]
    permission_map = {"update_status": [has_permission(ORDER_MANAGE)], "refund": [has_permission(ORDER_MANAGE)]}
    filterset_fields = ("status", "cancellation__refund_status")
    search_fields = ("number", "receiver_mobile", "receiver_name", "user__mobile")
    ordering_fields = ("created_at", "total")

    def get_queryset(self):
        return Order.objects.select_related("user", "shipment", "cancellation").prefetch_related(*ORDER_PREFETCH)

    def get_serializer_context(self) -> dict:
        return {**super().get_serializer_context(), "return_policy": ReturnPolicy.load()}

    @action(detail=True, methods=["patch"], url_path="status")
    def update_status(self, request: Request, pk: str | None = None) -> Response:
        """Change status and/or tracking code."""
        serializer = AdminOrderUpdateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        order = self.get_object()
        data = serializer.validated_data
        updated = change_status(order, data.get("status", order.status), data.get("tracking_code"))
        return success_response(AdminOrderSerializer(updated).data, messages.ORDER_UPDATED)

    @action(detail=True, methods=["post"])
    def refund(self, request: Request, pk: str | None = None) -> Response:
        """Record that a cancelled order's money was returned to the customer."""
        serializer = RegisterRefundSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        order = self.get_object()
        register_refund(order, serializer.validated_data["reference"])
        return success_response(self.get_serializer(self.get_queryset().get(pk=order.pk)).data, order_messages.REFUND_REGISTERED)
