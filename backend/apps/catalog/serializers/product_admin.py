from typing import Any

from rest_framework import serializers
from rest_framework.validators import UniqueValidator

from apps.accounts.models import User
from apps.catalog.models import FREIGHT_MODES, AttributeDefinition, AttributeKind, AttributeOption, Product, ProductAttributeValue, ShippingMode
from apps.catalog.serializers.color import ProductVariantAdminSerializer
from apps.catalog.serializers.cost import CostFieldsMixin
from apps.catalog.serializers.product_public import ProductImageSerializer
from apps.catalog.services.product import save_product
from apps.catalog.services.variant import variant_key
from apps.catalog.services.warranty import clean_warranty_info
from apps.common import messages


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


def _unique_validators() -> list[UniqueValidator]:
    """A deleted product keeps its slug and SKU so it can be restored; the message says so."""
    return [UniqueValidator(Product.objects.all()), UniqueValidator(Product.deleted_objects.all(), message=messages.PRODUCT_VALUE_OF_DELETED)]


class ProductAdminSerializer(CostFieldsMixin, serializers.ModelSerializer):
    """Admin product serializer; cost_price and profit are only for staff who may see purchase prices."""

    cost_fields = ("cost_price", "unit_profit")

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
            "insurance_cost", "weight_grams", "length_cm", "width_cm", "height_cm", "option_title", "stock", "sold_count", "is_active", "is_featured", "is_returnable", "tracks_serials", "warranty_months", "warranty_info", "shipping_mode", "special_shipping_provider", "meta_title",
            "meta_description", "final_price", "unit_profit", "attributes", "attribute_values", "images", "variants",
        )
        read_only_fields = ("sold_count",)
        extra_kwargs = {"slug": {"validators": _unique_validators()}, "sku": {"validators": _unique_validators()}}

    def get_unit_profit(self, obj: Product) -> int:
        return getattr(obj, "final_price", obj.price) - obj.cost_price

    def validate_warranty_info(self, value: str) -> str:
        return clean_warranty_info(value)

    def validate_variants(self, rows: list[dict[str, Any]]) -> list[dict[str, Any]]:
        if len({variant_key(row) for row in rows}) != len(rows):
            raise serializers.ValidationError("یک تنوع یا رنگ تکراری ثبت شده است؛ هر ترکیب را فقط یک‌بار وارد کنید.")
        if len({bool(row["option_name"]) for row in rows}) > 1:
            raise serializers.ValidationError("نام تنوع را برای همه‌ی ردیف‌ها وارد کنید.")
        if len({row["color"] is None for row in rows}) > 1:
            raise serializers.ValidationError("رنگ را برای همه‌ی ردیف‌ها انتخاب کنید یا برای هیچ‌کدام انتخاب نکنید.")
        return rows

    def validate(self, attrs: dict[str, Any]) -> dict[str, Any]:
        starts, ends = (attrs[name] if name in attrs else getattr(self.instance, name, None) for name in ("discount_starts_at", "discount_ends_at"))
        if starts and ends and ends <= starts:
            raise serializers.ValidationError({"discount_ends_at": "پایان تخفیف باید بعد از شروع آن باشد."})
        if attrs.get("discount_percent", 0) > 100:
            raise serializers.ValidationError({"discount_percent": "درصد تخفیف نمی‌تواند بیشتر از ۱۰۰ باشد."})
        self._check_shipping(attrs)
        self._check_color_amounts(attrs)
        return attrs

    def _check_shipping(self, attrs: dict[str, Any]) -> None:
        """A mode that includes freight needs a freight method; the other modes keep none."""
        if not {"shipping_mode", "special_shipping_provider"} & attrs.keys():
            return
        mode = attrs.get("shipping_mode", self.instance.shipping_mode if self.instance else ShippingMode.DEFAULT)
        provider = attrs["special_shipping_provider"] if "special_shipping_provider" in attrs else getattr(self.instance, "special_shipping_provider", None)
        if mode in FREIGHT_MODES and provider is None:
            raise serializers.ValidationError({"special_shipping_provider": "برای روش ارسال شامل باربری، باید یک روش باربری انتخاب کنید."})
        if mode not in FREIGHT_MODES:
            attrs["special_shipping_provider"] = None

    def _check_color_amounts(self, attrs: dict[str, Any]) -> None:
        """A variant's price and purchase price are the product's plus its difference; neither may end up negative."""
        if not {"price", "cost_price", "variants"} & attrs.keys():
            return
        variants = attrs["variants"] if "variants" in attrs else list(self.instance.variants.all()) if self.instance else []
        price = attrs.get("price", self.instance.price if self.instance else 0)
        cost = attrs.get("cost_price", self.instance.cost_price if self.instance else 0)
        rows = [(row.get("price_delta", 0), row.get("cost_delta", 0)) if isinstance(row, dict) else (row.price_delta, row.cost_delta) for row in variants]
        if attrs.keys() & {"price", "variants"} and any(price + price_delta < 0 for price_delta, _ in rows):
            raise serializers.ValidationError({"price": "با این قیمت، قیمت یکی از تنوع‌ها یا رنگ‌ها منفی می‌شود. تفاوت قیمت آن‌ها را اصلاح کنید یا قیمت بالاتری وارد کنید."})
        if attrs.keys() & {"cost_price", "variants"} and any(cost + cost_delta < 0 for _, cost_delta in rows):
            raise serializers.ValidationError({"cost_price": "با این قیمت خرید، بهای خرید یکی از تنوع‌ها یا رنگ‌ها منفی می‌شود. تفاوت بهای آن‌ها را اصلاح کنید یا مبلغ بالاتری وارد کنید."})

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
