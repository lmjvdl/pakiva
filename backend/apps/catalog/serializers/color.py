from rest_framework import serializers

from apps.catalog.models import Color, ProductVariant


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
        fields = ("id", "color", "color_name", "color_hex", "stock")
        read_only_fields = ("id",)


class ProductVariantPublicSerializer(serializers.ModelSerializer):
    """Storefront color option; `stock` lets the UI cap the quantity picker."""

    name = serializers.CharField(source="color.name")
    hex_code = serializers.CharField(source="color.hex_code")
    in_stock = serializers.SerializerMethodField()

    class Meta:
        model = ProductVariant
        fields = ("id", "name", "hex_code", "stock", "in_stock")

    def get_in_stock(self, obj: ProductVariant) -> bool:
        return obj.stock > 0
