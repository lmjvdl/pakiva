from rest_framework import serializers

from apps.accounting.models import Account
from apps.catalog.models import Product, ProductVariant
from apps.inventory.models import StockUnit, StockUnitEvent
from apps.inventory.services.units import warranty_state


class UnitEventSerializer(serializers.ModelSerializer):
    class Meta:
        model = StockUnitEvent
        fields = ("id", "kind", "note", "created_at")
        read_only_fields = fields


class StockUnitSerializer(serializers.ModelSerializer):
    product_title = serializers.CharField(source="product.title", read_only=True)
    variant_label = serializers.CharField(source="variant.label", read_only=True, default="")
    status_label = serializers.CharField(source="get_status_display", read_only=True)
    warranty = serializers.SerializerMethodField()
    events = UnitEventSerializer(many=True, read_only=True)

    class Meta:
        model = StockUnit
        fields = (
            "id", "product", "product_title", "variant_label", "serial", "status", "status_label", "cost", "sold_at", "sold_price", "warranty_ends_on", "warranty",
            "buyer_name", "buyer_mobile", "note", "events",
        )
        read_only_fields = fields

    def get_warranty(self, obj: StockUnit) -> dict[str, object]:
        return warranty_state(obj)


class UnitNoteSerializer(serializers.Serializer):
    note = serializers.CharField(max_length=300, allow_blank=True, default="")


class TradeInSerializer(serializers.Serializer):
    product = serializers.PrimaryKeyRelatedField(queryset=Product.objects.filter(tracks_serials=True))
    variant = serializers.PrimaryKeyRelatedField(queryset=ProductVariant.objects.all(), required=False, allow_null=True, default=None)
    serial = serializers.CharField(max_length=40)
    cost = serializers.IntegerField(min_value=0)
    seller_name = serializers.CharField(max_length=150)
    payment_account = serializers.PrimaryKeyRelatedField(queryset=Account.objects.filter(is_active=True, is_postable=True))
    date = serializers.DateField()
    note = serializers.CharField(max_length=200, allow_blank=True, default="")


class AssignSerializer(serializers.Serializer):
    order_item = serializers.IntegerField()
    serials = serializers.ListField(child=serializers.CharField(max_length=40), allow_empty=False)
