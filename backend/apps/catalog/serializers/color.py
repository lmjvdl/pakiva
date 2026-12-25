from typing import Any

from rest_framework import serializers

from apps.catalog.models import Color, ProductVariant
from apps.catalog.selectors.products import variant_prices
from apps.catalog.serializers.cost import CostFieldsMixin
from apps.catalog.serializers.installments import InstallmentsMixin


class ColorAdminSerializer(serializers.ModelSerializer):
    class Meta:
        model = Color
        fields = ("id", "name", "hex_code", "sort_order", "is_active")


class ProductVariantAdminSerializer(CostFieldsMixin, serializers.ModelSerializer):
    """Admin view/input of one variant: a variety name and/or a color, with its stock.

    A sent `id` keeps an existing variant (and the carts and orders pointing at it) when its name or color changes.
    """

    cost_fields = ("cost_delta",)

    id = serializers.IntegerField(required=False)
    option_name = serializers.CharField(max_length=60, required=False, allow_blank=True, default="")
    color = serializers.PrimaryKeyRelatedField(queryset=Color.objects.filter(is_active=True), required=False, allow_null=True, default=None)
    color_name = serializers.CharField(read_only=True)
    color_hex = serializers.CharField(read_only=True)
    variant_label = serializers.CharField(source="label", read_only=True)

    class Meta:
        model = ProductVariant
        fields = ("id", "option_name", "color", "color_name", "color_hex", "variant_label", "stock", "price_delta", "cost_delta")

    def validate_option_name(self, value: str) -> str:
        return " ".join(value.split())

    def validate(self, attrs: dict[str, Any]) -> dict[str, Any]:
        # A PATCH of the product skips field defaults of its nested rows, so they are applied here.
        attrs = {"option_name": "", "color": None, **attrs}
        if not attrs["option_name"] and attrs["color"] is None:
            raise serializers.ValidationError({"option_name": "برای هر ردیف، نام تنوع یا رنگ را مشخص کنید."})
        return attrs


class ProductVariantPublicSerializer(InstallmentsMixin, serializers.ModelSerializer):
    """Storefront choice: `name`/`hex_code` are the color (empty without one); `stock` lets the UI cap the quantity picker."""

    name = serializers.CharField(source="color_name")
    hex_code = serializers.CharField(source="color_hex")
    in_stock = serializers.SerializerMethodField()
    price = serializers.SerializerMethodField()
    final_price = serializers.SerializerMethodField()
    installments = serializers.SerializerMethodField()

    class Meta:
        model = ProductVariant
        fields = ("id", "option_name", "name", "hex_code", "stock", "in_stock", "price", "final_price", "installments")

    def _prices(self, obj: ProductVariant) -> tuple[int, int]:
        return variant_prices(self.context["product"], obj)

    def get_price(self, obj: ProductVariant) -> int:
        return self._prices(obj)[0]

    def get_final_price(self, obj: ProductVariant) -> int:
        return self._prices(obj)[1]

    def get_installments(self, obj: ProductVariant) -> list[dict[str, object]]:
        return self.installment_offers(self._prices(obj)[1])

    def get_in_stock(self, obj: ProductVariant) -> bool:
        return obj.stock > 0
