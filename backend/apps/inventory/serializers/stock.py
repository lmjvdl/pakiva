from rest_framework import serializers

from apps.catalog.models import Product, ProductVariant
from apps.catalog.codenames import PRODUCT_COST_VIEW
from apps.catalog.selectors.products import variant_prices
from apps.inventory.models import MovementKind, StockMovement
from apps.rbac.services.access import user_has_permission

ADJUST_KINDS = (MovementKind.ADJUSTMENT, MovementKind.DAMAGE, MovementKind.LOSS, MovementKind.RETURN)


def can_see_cost(serializer: serializers.Serializer) -> bool:
    request = serializer.context.get("request")
    return bool(request) and user_has_permission(request.user, PRODUCT_COST_VIEW)


class StockVariantSerializer(serializers.ModelSerializer):
    variant_label = serializers.CharField(source="label", read_only=True)
    final_price = serializers.SerializerMethodField()

    class Meta:
        model = ProductVariant
        fields = ("id", "option_name", "color_name", "color_hex", "variant_label", "stock", "final_price")

    def get_final_price(self, obj: ProductVariant) -> int:
        return variant_prices(self.context["product"], obj)[1]


class StockUnitSerializer(serializers.ModelSerializer):
    """A product row of the warehouse list, with its variants."""

    variants = serializers.SerializerMethodField()
    category_name = serializers.CharField(source="category.name", read_only=True)
    low_level = serializers.IntegerField(read_only=True)
    final_price = serializers.IntegerField(read_only=True)
    status = serializers.SerializerMethodField()
    image = serializers.SerializerMethodField()
    cost_price = serializers.SerializerMethodField()

    class Meta:
        model = Product
        fields = ("id", "title", "sku", "category_name", "stock", "reorder_level", "low_level", "final_price", "status", "image", "cost_price", "is_active", "tracks_serials", "option_title", "variants")

    def get_variants(self, obj: Product) -> list[dict]:
        return StockVariantSerializer(obj.variants.all(), many=True, context={**self.context, "product": obj}).data

    def get_status(self, obj: Product) -> str:
        if obj.stock == 0:
            return "out"
        return "low" if obj.stock <= obj.low_level else "ok"

    def get_image(self, obj: Product) -> str | None:
        cover = next(iter(obj.images.all()), None)
        return cover.image.url if cover else None

    def get_cost_price(self, obj: Product) -> int | None:
        return obj.cost_price if can_see_cost(self) else None


class StockMovementSerializer(serializers.ModelSerializer):
    kind_label = serializers.CharField(source="get_kind_display", read_only=True)
    actor_name = serializers.SerializerMethodField()
    unit_cost = serializers.SerializerMethodField()

    class Meta:
        model = StockMovement
        fields = (
            "id", "created_at", "product", "variant", "product_title", "sku", "option_name", "color_name", "variant_label", "kind", "kind_label", "delta",
            "balance_after", "unit_cost", "reference", "note", "actor_name",
        )

    def get_actor_name(self, obj: StockMovement) -> str:
        if obj.actor is None:
            return "سیستم"
        return obj.actor.get_full_name() or obj.actor.mobile or obj.actor.username

    def get_unit_cost(self, obj: StockMovement) -> int | None:
        return obj.unit_cost if can_see_cost(self) else None


class AdjustInputSerializer(serializers.Serializer):
    product = serializers.PrimaryKeyRelatedField(queryset=Product.objects.all())
    variant = serializers.PrimaryKeyRelatedField(queryset=ProductVariant.objects.all(), required=False, allow_null=True)
    kind = serializers.ChoiceField(choices=[(kind.value, kind.label) for kind in ADJUST_KINDS])
    delta = serializers.IntegerField()
    note = serializers.CharField(required=False, allow_blank=True, max_length=300)


class ReorderLevelInputSerializer(serializers.Serializer):
    product = serializers.PrimaryKeyRelatedField(queryset=Product.objects.all())
    reorder_level = serializers.IntegerField(min_value=0, max_value=1_000_000)


class UnitChangeSerializer(serializers.Serializer):
    variant = serializers.PrimaryKeyRelatedField(queryset=ProductVariant.objects.all(), allow_null=True)
    delta = serializers.IntegerField()


class AdjustUnitsInputSerializer(serializers.Serializer):
    """Corrections of several units of one product, stored together."""

    product = serializers.PrimaryKeyRelatedField(queryset=Product.objects.all())
    changes = UnitChangeSerializer(many=True, allow_empty=False)
    note = serializers.CharField(required=False, allow_blank=True, max_length=300, default="")
