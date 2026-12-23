import json
from typing import Any

from rest_framework import serializers

from apps.returns import messages
from apps.returns.models import ReturnItem, ReturnPhoto, ReturnRequest
from apps.returns.validators.iban import is_valid_iban, normalize_iban


class ReturnItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = ReturnItem
        fields = ("id", "title", "sku", "option_name", "color_name", "quantity", "unit_price", "reason_title", "note", "accepted_quantity", "inspection_note")


class ReturnItemAdminSerializer(ReturnItemSerializer):
    class Meta(ReturnItemSerializer.Meta):
        fields = (*ReturnItemSerializer.Meta.fields, "insurance_cost", "reason_fault", "restocked_quantity")


class ReturnPhotoSerializer(serializers.ModelSerializer):
    url = serializers.SerializerMethodField()

    class Meta:
        model = ReturnPhoto
        fields = ("id", "original_name", "url")

    def get_url(self, obj: ReturnPhoto) -> str:
        """Authenticated download route (the file itself is never publicly served)."""
        prefix = "admin/returns" if self.context.get("staff") else "returns"
        return f"/api/{prefix}/photos/{obj.pk}/"


class ReturnEventSerializer(serializers.Serializer):
    status = serializers.CharField()
    label = serializers.SerializerMethodField()
    created_at = serializers.DateTimeField()

    def get_label(self, obj: Any) -> str:
        return obj.get_status_display()


class ReturnRequestSerializer(serializers.ModelSerializer):
    """What the customer sees of their own request (no internal note, no cost data)."""

    status_label = serializers.CharField(source="get_status_display", read_only=True)
    order_number = serializers.CharField(source="order.number", read_only=True)
    items = ReturnItemSerializer(many=True, read_only=True)
    photos = ReturnPhotoSerializer(many=True, read_only=True)
    timeline = ReturnEventSerializer(source="events", many=True, read_only=True)
    instructions = serializers.SerializerMethodField()

    class Meta:
        model = ReturnRequest
        fields = (
            "number", "status", "status_label", "order_number", "customer_note", "refund_iban", "refund_holder", "return_tracking_code",
            "admin_response", "items_refund", "shipping_refund", "adjustment", "adjustment_note", "refund_amount", "refund_reference",
            "created_at", "received_at", "refunded_at", "items", "photos", "timeline", "instructions",
        )

    def get_instructions(self, obj: ReturnRequest) -> str:
        """How to send the goods back; only relevant while the customer still has to ship them."""
        return self.context.get("instructions", "") if obj.status == "approved" else ""


class ReturnRequestAdminSerializer(ReturnRequestSerializer):
    items = ReturnItemAdminSerializer(many=True, read_only=True)
    customer_mobile = serializers.CharField(source="user.mobile", read_only=True)
    order_id = serializers.IntegerField(read_only=True)
    order_total = serializers.IntegerField(source="order.total", read_only=True)

    class Meta(ReturnRequestSerializer.Meta):
        fields = (*ReturnRequestSerializer.Meta.fields, "id", "customer_mobile", "order_id", "order_total", "admin_note")


class ReturnLineInputSerializer(serializers.Serializer):
    order_item = serializers.IntegerField(min_value=1)
    quantity = serializers.IntegerField(min_value=1)
    reason = serializers.IntegerField(min_value=1)
    note = serializers.CharField(max_length=500, required=False, allow_blank=True, default="")


class IbanField(serializers.CharField):
    """Iranian IBAN, normalized (upper-case, no spaces); blank is allowed."""

    def __init__(self, **kwargs: Any) -> None:
        super().__init__(max_length=40, allow_blank=True, **kwargs)

    def to_internal_value(self, data: Any) -> str:
        iban = normalize_iban(super().to_internal_value(data))
        if iban and not is_valid_iban(iban):
            raise serializers.ValidationError(messages.IBAN_INVALID)
        return iban


class ReturnCreateSerializer(serializers.Serializer):
    """Multipart body: `items` is a JSON list, photos arrive as repeated `photos` files."""

    order_number = serializers.CharField(max_length=20)
    items = serializers.CharField()
    note = serializers.CharField(max_length=1000, required=False, allow_blank=True, default="")
    refund_iban = IbanField(required=False, default="")
    refund_holder = serializers.CharField(max_length=100, required=False, allow_blank=True, default="")

    def validate_items(self, value: str) -> list[dict[str, Any]]:
        try:
            raw = json.loads(value)
        except ValueError as error:
            raise serializers.ValidationError(messages.ITEMS_INVALID) from error
        if not isinstance(raw, list):
            raise serializers.ValidationError(messages.ITEMS_INVALID)
        lines = ReturnLineInputSerializer(data=raw, many=True)
        if not lines.is_valid():
            raise serializers.ValidationError(messages.ITEMS_INVALID)
        return lines.validated_data


class ReturnDetailsSerializer(serializers.Serializer):
    return_tracking_code = serializers.CharField(max_length=60, required=False, allow_blank=True)
    refund_iban = IbanField(required=False)
    refund_holder = serializers.CharField(max_length=100, required=False, allow_blank=True)


class ResponseSerializer(serializers.Serializer):
    response = serializers.CharField(max_length=1000, required=False, allow_blank=True, default="")


class InspectionItemSerializer(serializers.Serializer):
    id = serializers.IntegerField(min_value=1)
    accepted_quantity = serializers.IntegerField(min_value=0)
    restock_quantity = serializers.IntegerField(min_value=0)
    note = serializers.CharField(max_length=300, required=False, allow_blank=True, default="")


class InspectionSerializer(ResponseSerializer):
    items = InspectionItemSerializer(many=True, allow_empty=False)


class RefundSerializer(serializers.Serializer):
    adjustment = serializers.IntegerField(required=False, default=0)
    adjustment_note = serializers.CharField(max_length=300, required=False, allow_blank=True, default="")
    reference = serializers.CharField(max_length=100, required=False, allow_blank=True, default="")


class AdminNoteSerializer(serializers.Serializer):
    admin_note = serializers.CharField(max_length=1000, allow_blank=True)
