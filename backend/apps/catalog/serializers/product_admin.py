from typing import Any

from rest_framework import serializers

from apps.accounts.models import User
from apps.catalog.models import AttributeDefinition, AttributeKind, AttributeOption, Product, ProductAttributeValue
from apps.catalog.serializers.color import ProductVariantAdminSerializer
from apps.catalog.serializers.product_public import ProductImageSerializer
from apps.catalog.services.product import save_product


class ProductAttributeInputSerializer(serializers.Serializer):
    attribute = serializers.PrimaryKeyRelatedField(queryset=AttributeDefinition.objects.all())
    option = serializers.PrimaryKeyRelatedField(queryset=AttributeOption.objects.all(), required=False, allow_null=True)
    value_text = serializers.CharField(required=False, allow_blank=True, max_length=255)
    value_number = serializers.DecimalField(max_digits=14, decimal_places=3, required=False, allow_null=True)
    value_bool = serializers.BooleanField(required=False, allow_null=True)

    def validate(self, attrs: dict[str, Any]) -> dict[str, Any]:
        attribute: AttributeDefinition = attrs["attribute"]
        required = {
            AttributeKind.CHOICE: "option", AttributeKind.TEXT: "value_text",
            AttributeKind.NUMBER: "value_number", AttributeKind.BOOLEAN: "value_bool",
        }[attribute.kind]
        if attrs.get(required) in (None, ""):
            raise serializers.ValidationError({required: "این فیلد برای این ویژگی الزامی است."})
        option = attrs.get("option")
        if option and option.attribute_id != attribute.pk:
            raise serializers.ValidationError({"option": "گزینه متعلق به این ویژگی نیست."})
        attrs.setdefault(required, attrs.get(required))
        return attrs


class ProductAttributeOutputSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductAttributeValue
        fields = ("attribute", "option", "value_text", "value_number", "value_bool")


class ProductAdminSerializer(serializers.ModelSerializer):
    """Admin product serializer: includes cost_price and profit data."""

    attributes = ProductAttributeInputSerializer(many=True, write_only=True, required=False)
    attribute_values = ProductAttributeOutputSerializer(many=True, read_only=True)
    images = ProductImageSerializer(many=True, read_only=True)
    variants = ProductVariantAdminSerializer(many=True, required=False)
    final_price = serializers.IntegerField(read_only=True)
    unit_profit = serializers.SerializerMethodField()

    class Meta:
        model = Product
        fields = (
            "id", "title", "slug", "sku", "brand", "category", "owner", "short_description", "description",
            "price", "discount_percent", "discount_starts_at", "discount_ends_at", "cost_price",
            "insurance_cost", "weight_grams", "length_cm", "width_cm", "height_cm", "stock", "sold_count", "is_active", "is_featured", "is_returnable", "meta_title",
            "meta_description", "final_price", "unit_profit", "attributes", "attribute_values", "images", "variants",
        )
        read_only_fields = ("sold_count",)

    def get_unit_profit(self, obj: Product) -> int:
        return getattr(obj, "final_price", obj.price) - obj.cost_price

    def validate_variants(self, rows: list[dict[str, Any]]) -> list[dict[str, Any]]:
        colors = [row["color"].pk for row in rows]
        if len(colors) != len(set(colors)):
            raise serializers.ValidationError("هر رنگ را فقط یک‌بار می‌توانید برای یک محصول ثبت کنید.")
        return rows

    def validate(self, attrs: dict[str, Any]) -> dict[str, Any]:
        starts, ends = attrs.get("discount_starts_at"), attrs.get("discount_ends_at")
        if starts and ends and ends <= starts:
            raise serializers.ValidationError({"discount_ends_at": "پایان تخفیف باید بعد از شروع آن باشد."})
        if attrs.get("discount_percent", 0) > 100:
            raise serializers.ValidationError({"discount_percent": "درصد تخفیف نمی‌تواند بیشتر از ۱۰۰ باشد."})
        return attrs

    def _actor(self) -> User | None:
        user = getattr(self.context.get("request"), "user", None)
        return user if user is not None and user.is_authenticated else None

    def create(self, validated_data: dict[str, Any]) -> Product:
        attributes = validated_data.pop("attributes", None)
        variants = validated_data.pop("variants", None)
        return save_product(None, validated_data, attributes, variants, self._actor())

    def update(self, instance: Product, validated_data: dict[str, Any]) -> Product:
        attributes = validated_data.pop("attributes", None)
        variants = validated_data.pop("variants", None)
        return save_product(instance, validated_data, attributes, variants, self._actor())
