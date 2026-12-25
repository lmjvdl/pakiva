from rest_framework import serializers

from apps.common import messages
from apps.catalog.serializers.cost import CostFieldsMixin
from apps.common.iban import RefundAccountSerializer
from apps.orders.models import Order, OrderCancellation, OrderItem, OrderStatus, OrderStatusEvent
from apps.orders.services.status import CANCELLABLE_STATUSES
from apps.returns.models import ReturnPolicy
from apps.shipping.services.pickup import pickup_info
from apps.returns.selectors.eligibility import order_return_state, returnable_quantity


class OrderItemSerializer(serializers.ModelSerializer):
    """Customer-facing line: no cost price."""

    line_total = serializers.SerializerMethodField()
    returnable_quantity = serializers.SerializerMethodField()
    slug = serializers.CharField(source="product.slug", default=None, read_only=True)
    image = serializers.SerializerMethodField()

    class Meta:
        model = OrderItem
        fields = ("id", "slug", "title", "image", "sku", "brand_name", "option_name", "color_name", "color_hex", "quantity", "original_price", "discount_percent", "unit_price", "insurance_cost", "line_total", "is_returnable", "returnable_quantity")

    def get_returnable_quantity(self, obj: OrderItem) -> int:
        return returnable_quantity(obj)

    def get_image(self, obj: OrderItem) -> str | None:
        images = list(obj.product.images.all()) if obj.product else []
        return images[0].image.url if images else None

    def get_line_total(self, obj: OrderItem) -> int:
        return obj.unit_price * obj.quantity


class OrderStatusEventSerializer(serializers.ModelSerializer):
    label = serializers.CharField(source="get_status_display", read_only=True)

    class Meta:
        model = OrderStatusEvent
        fields = ("status", "label", "created_at")


class OrderReturnSerializer(serializers.Serializer):
    """A return request of the order, as a short line in the order page."""

    id = serializers.IntegerField()
    number = serializers.CharField()
    status = serializers.CharField()
    status_label = serializers.CharField(source="get_status_display")
    created_at = serializers.DateTimeField()


class OrderCancellationSerializer(serializers.ModelSerializer):
    refund_status_label = serializers.CharField(source="get_refund_status_display", read_only=True)

    class Meta:
        model = OrderCancellation
        fields = ("by_customer", "reason", "refund_amount", "refund_iban", "refund_holder", "refund_status", "refund_status_label", "refund_reference", "refunded_at", "created_at")


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)
    status_label = serializers.CharField(source="get_status_display", read_only=True)
    status_message = serializers.SerializerMethodField()
    timeline = OrderStatusEventSerializer(source="events", many=True, read_only=True)
    return_info = serializers.SerializerMethodField()
    returns = OrderReturnSerializer(source="return_requests", many=True, read_only=True)
    pickup = serializers.SerializerMethodField()
    shipping_note = serializers.SerializerMethodField()
    can_cancel = serializers.SerializerMethodField()
    cancellation = OrderCancellationSerializer(read_only=True, default=None)

    class Meta:
        model = Order
        fields = (
            "shipping_is_pickup", "pickup",
            "number", "status", "status_label", "status_message", "receiver_name", "receiver_mobile", "province",
            "city", "postal_code", "address_line", "items_total", "insurance_total", "discount_code", "discount_amount", "shipping_cost",
            "shipping_provider", "shipping_pay_on_delivery", "shipping_needs_coordination", "shipping_note", "total", "tracking_code", "paid_at", "created_at", "timeline", "items", "return_info", "returns", "can_cancel", "cancellation",
        )

    def get_can_cancel(self, obj: Order) -> bool:
        """Whether the customer may call the order off: any time before it is handed to the carrier."""
        return obj.status == OrderStatus.PENDING_PAYMENT or obj.status in CANCELLABLE_STATUSES

    def get_shipping_note(self, obj: Order) -> str:
        """The method's explanation (freight coordination, pay on delivery), read from the provider the order used."""
        return obj.shipping_provider_ref.description if obj.shipping_provider_ref else ""

    def get_pickup(self, obj: Order) -> dict[str, object] | None:
        info = pickup_info() if obj.shipping_is_pickup else None
        return info.as_dict() if info else None

    def get_status_message(self, obj: Order) -> str:
        return messages.ORDER_STATUS_MESSAGES[obj.status]

    def get_return_info(self, obj: Order) -> dict[str, object]:
        """Whether a return can be requested now; the policy is loaded once per request via the serializer context."""
        policy = self.context.get("return_policy") or ReturnPolicy.load()
        state = order_return_state(obj, policy)
        return {"eligible": state.eligible, "message": state.message, "deadline": state.deadline, "window_days": policy.window_days}


class AdminOrderItemSerializer(CostFieldsMixin, OrderItemSerializer):
    cost_fields = ("cost_price",)

    class Meta(OrderItemSerializer.Meta):
        fields = (*OrderItemSerializer.Meta.fields, "cost_price")


class AdminOrderSerializer(OrderSerializer):
    items = AdminOrderItemSerializer(many=True, read_only=True)
    customer_mobile = serializers.CharField(source="user.mobile", read_only=True)
    has_shipment = serializers.SerializerMethodField()

    class Meta(OrderSerializer.Meta):
        fields = (*OrderSerializer.Meta.fields, "id", "customer_mobile", "has_shipment")

    def get_has_shipment(self, obj: Order) -> bool:
        return getattr(obj, "shipment", None) is not None


class AdminOrderUpdateSerializer(serializers.Serializer):
    status = serializers.ChoiceField(choices=OrderStatus.choices, required=False)
    tracking_code = serializers.CharField(max_length=60, required=False, allow_blank=True)


class AddressChoiceSerializer(serializers.Serializer):
    address_id = serializers.IntegerField(min_value=1)
    shipping_provider_id = serializers.IntegerField(min_value=1, required=False)
    discount_code = serializers.CharField(max_length=30, required=False, allow_blank=True)
    pickup_confirmed = serializers.BooleanField(required=False, default=False)
    gateway_id = serializers.IntegerField(min_value=1, required=False)


class CancelPaidOrderSerializer(RefundAccountSerializer):
    """Cancelling a paid order needs the account its money goes back to."""

    reason = serializers.CharField(max_length=500, required=False, allow_blank=True, default="")


class RegisterRefundSerializer(serializers.Serializer):
    reference = serializers.CharField(max_length=100, required=False, allow_blank=True, default="")
