from rest_framework import serializers

from apps.accounting.models import Account
from apps.catalog.models import Product, ProductVariant
from apps.inventory.models import InStoreSale


class InStoreSaleInputSerializer(serializers.Serializer):
    product = serializers.PrimaryKeyRelatedField(queryset=Product.objects.all())
    variant = serializers.PrimaryKeyRelatedField(queryset=ProductVariant.objects.all(), required=False, allow_null=True)
    quantity = serializers.IntegerField(min_value=1, max_value=1_000_000)
    unit_price = serializers.IntegerField(min_value=0, required=False, allow_null=True)
    payment_account = serializers.PrimaryKeyRelatedField(queryset=Account.objects.filter(is_active=True), required=False, allow_null=True)
    serial = serializers.CharField(max_length=32, required=False, allow_blank=True, default="")


class InStoreSaleSerializer(serializers.ModelSerializer):
    total = serializers.SerializerMethodField()
    actor_name = serializers.SerializerMethodField()
    is_voided = serializers.SerializerMethodField()

    class Meta:
        model = InStoreSale
        fields = ("id", "product", "variant", "title", "sku", "option_name", "color_name", "variant_label", "quantity", "unit_price", "total", "sold_at", "voided_at", "is_voided", "actor_name")

    def get_total(self, obj: InStoreSale) -> int:
        return obj.quantity * obj.unit_price

    def get_is_voided(self, obj: InStoreSale) -> bool:
        return obj.voided_at is not None

    def get_actor_name(self, obj: InStoreSale) -> str:
        user = obj.actor
        return (user.get_full_name() or user.mobile or user.username) if user else "—"
