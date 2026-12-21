from typing import Any

from rest_framework import serializers

from apps.catalog.models import Product, ProductVariant
from apps.inventory import messages
from apps.inventory.models import StockReceipt, StockReceiptLine, Supplier
from apps.inventory.services.receipt import create_receipt, update_receipt


class SupplierSerializer(serializers.ModelSerializer):
    receipts_count = serializers.IntegerField(source="receipts.count", read_only=True)

    class Meta:
        model = Supplier
        fields = ("id", "name", "phone", "address", "note", "is_active", "receipts_count")


class ReceiptLineSerializer(serializers.ModelSerializer):
    product = serializers.PrimaryKeyRelatedField(queryset=Product.objects.all())
    variant = serializers.PrimaryKeyRelatedField(queryset=ProductVariant.objects.all(), required=False, allow_null=True)
    product_title = serializers.CharField(source="product.title", read_only=True)
    sku = serializers.CharField(source="product.sku", read_only=True)
    color_name = serializers.SerializerMethodField()
    quantity = serializers.IntegerField(min_value=1, max_value=1_000_000)
    unit_cost = serializers.IntegerField(min_value=0)
    line_total = serializers.SerializerMethodField()
    serials = serializers.ListField(child=serializers.CharField(max_length=40), required=False, default=list)
    tracks_serials = serializers.BooleanField(source="product.tracks_serials", read_only=True)

    class Meta:
        model = StockReceiptLine
        fields = ("id", "product", "variant", "product_title", "sku", "color_name", "quantity", "unit_cost", "line_total", "serials", "tracks_serials")

    def get_color_name(self, obj: StockReceiptLine) -> str:
        return obj.variant.color.name if obj.variant else ""

    def get_line_total(self, obj: StockReceiptLine) -> int:
        return obj.quantity * obj.unit_cost

    def validate(self, attrs: dict[str, Any]) -> dict[str, Any]:
        product, variant = attrs["product"], attrs.get("variant")
        if variant is None and product.variants.exists():
            raise serializers.ValidationError({"variant": messages.STOCK_VARIANT_REQUIRED})
        if variant is not None and variant.product_id != product.pk:
            raise serializers.ValidationError({"variant": messages.STOCK_VARIANT_INVALID})
        return attrs


class ReceiptSerializer(serializers.ModelSerializer):
    lines = ReceiptLineSerializer(many=True)
    supplier_name = serializers.CharField(source="supplier.name", read_only=True, default="")
    status_label = serializers.CharField(source="get_status_display", read_only=True)
    total = serializers.SerializerMethodField()
    units = serializers.SerializerMethodField()
    created_by_name = serializers.SerializerMethodField()

    class Meta:
        model = StockReceipt
        fields = (
            "id", "number", "supplier", "supplier_name", "invoice_number", "note", "status", "status_label", "lines", "total", "units",
            "created_by_name", "created_at", "confirmed_at",
        )
        read_only_fields = ("number", "status", "confirmed_at", "created_at")

    def get_total(self, obj: StockReceipt) -> int:
        return sum(line.quantity * line.unit_cost for line in obj.lines.all())

    def get_units(self, obj: StockReceipt) -> int:
        return sum(line.quantity for line in obj.lines.all())

    def get_created_by_name(self, obj: StockReceipt) -> str:
        user = obj.created_by
        return (user.get_full_name() or user.mobile or user.username) if user else "—"

    def validate_lines(self, lines: list[dict[str, Any]]) -> list[dict[str, Any]]:
        if not lines:
            raise serializers.ValidationError(messages.RECEIPT_EMPTY)
        keys = [(row["product"].pk, row["variant"].pk if row.get("variant") else None) for row in lines]
        if len(keys) != len(set(keys)):
            raise serializers.ValidationError(messages.RECEIPT_DUPLICATE_LINE)
        return lines

    def create(self, validated_data: dict[str, Any]) -> StockReceipt:
        lines = validated_data.pop("lines")
        return create_receipt(validated_data, lines, self.context["request"].user)

    def update(self, instance: StockReceipt, validated_data: dict[str, Any]) -> StockReceipt:
        lines = validated_data.pop("lines", None)
        return update_receipt(instance, validated_data, lines)
