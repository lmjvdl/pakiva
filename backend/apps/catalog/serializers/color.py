from rest_framework import serializers

from apps.catalog.models import Color, ProductVariant
from apps.catalog.selectors.products import variant_prices


class ColorAdminSerializer(serializers.ModelSerializer):
    class Meta:
        model = Color
        fields = ("id", "name", "hex_code", "sort_order", "is_active")


class ProductVariantAdminSerializer(serializers.ModelSerializer):
    """Admin view/input of one color variant: pick a color and set its stock."""

    color = serializers.PrimaryKeyRelatedField(queryset=Color.objects.filter(is_active=True))
    color_name = serializers.CharField(source="color.name", read_only=True)
    color_hex = serializers.CharField(source="color.hex_code", read_only=True)

    class Meta:
        model = ProductVariant
        fields = ("id", "color", "color_name", "color_hex", "stock", "price_delta", "cost_delta")
        read_only_fields = ("id",)


class ProductVariantPublicSerializer(serializers.ModelSerializer):
    """Storefront color option; `stock` lets the UI cap the quantity picker."""

    name = serializers.CharField(source="color.name")
    hex_code = serializers.CharField(source="color.hex_code")
    in_stock = serializers.SerializerMethodField()
    price = serializers.SerializerMethodField()
    final_price = serializers.SerializerMethodField()

    class Meta:
        model = ProductVariant
        fields = ("id", "name", "hex_code", "stock", "in_stock", "price", "final_price")

    def _prices(self, obj: ProductVariant) -> tuple[int, int]:
        return variant_prices(self.context["product"], obj)

    def get_price(self, obj: ProductVariant) -> int:
        return self._prices(obj)[0]

    def get_final_price(self, obj: ProductVariant) -> int:
        return self._prices(obj)[1]

    def get_in_stock(self, obj: ProductVariant) -> bool:
        return obj.stock > 0
