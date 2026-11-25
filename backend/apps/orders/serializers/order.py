from rest_framework import serializers

from apps.common import messages
from apps.orders.models import Order, OrderItem, OrderStatus


class OrderItemSerializer(serializers.ModelSerializer):
    """Customer-facing line: no cost price."""

    line_total = serializers.SerializerMethodField()
    slug = serializers.CharField(source="product.slug", default=None, read_only=True)

    class Meta:
        model = OrderItem
        fields = ("id", "slug", "title", "sku", "brand_name", "quantity", "original_price", "discount_percent", "unit_price", "insurance_cost", "line_total")

    def get_line_total(self, obj: OrderItem) -> int:
        return obj.unit_price * obj.quantity


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)
    status_label = serializers.CharField(source="get_status_display", read_only=True)
    status_message = serializers.SerializerMethodField()

    class Meta:
        model = Order
        fields = (
            "number", "status", "status_label", "status_message", "receiver_name", "receiver_mobile", "province",
            "city", "postal_code", "address_line", "items_total", "insurance_total", "shipping_cost",
            "shipping_provider", "total", "tracking_code", "paid_at", "created_at", "items",
        )

    def get_status_message(self, obj: Order) -> str:
        return messages.ORDER_STATUS_MESSAGES[obj.status]


class AdminOrderItemSerializer(OrderItemSerializer):
    class Meta(OrderItemSerializer.Meta):
        fields = (*OrderItemSerializer.Meta.fields, "cost_price")


class AdminOrderSerializer(OrderSerializer):
    items = AdminOrderItemSerializer(many=True, read_only=True)
    customer_mobile = serializers.CharField(source="user.mobile", read_only=True)

    class Meta(OrderSerializer.Meta):
        fields = (*OrderSerializer.Meta.fields, "id", "customer_mobile")


class AdminOrderUpdateSerializer(serializers.Serializer):
    status = serializers.ChoiceField(choices=OrderStatus.choices, required=False)
    tracking_code = serializers.CharField(max_length=60, required=False, allow_blank=True)


class AddressChoiceSerializer(serializers.Serializer):
    address_id = serializers.IntegerField(min_value=1)
