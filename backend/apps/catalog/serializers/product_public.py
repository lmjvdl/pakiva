from rest_framework import serializers

from apps.catalog.models import Product, ProductImage, ShippingMode
from apps.catalog.selectors.categories import breadcrumbs
from apps.catalog.selectors.products import variant_prices
from apps.catalog.serializers.color import ProductVariantPublicSerializer
from apps.catalog.serializers.installments import InstallmentsMixin
from apps.shipping.messages import FREIGHT_TIPAX_NOTE, FREIGHT_TIPAX_TITLE, TIPAX_NOTE, TIPAX_TITLE


class ProductImageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductImage
        fields = ("id", "image", "kind", "alt", "sort_order")


class _BrandMiniSerializer(serializers.Serializer):
    id = serializers.IntegerField()
    name = serializers.CharField()
    slug = serializers.CharField()
    icon = serializers.ImageField()


class _CategoryMiniSerializer(serializers.Serializer):
    id = serializers.IntegerField()
    name = serializers.CharField()
    slug = serializers.CharField()


class ProductListSerializer(InstallmentsMixin, serializers.ModelSerializer):
    """Storefront card data. Never includes cost_price."""

    brand = _BrandMiniSerializer(allow_null=True)
    category = _CategoryMiniSerializer()
    cover = serializers.SerializerMethodField()
    final_price = serializers.IntegerField()
    discount_percent = serializers.SerializerMethodField()
    has_discount = serializers.BooleanField(source="is_discounted")
    discount_ends_at = serializers.SerializerMethodField()
    in_stock = serializers.SerializerMethodField()
    colors = serializers.SerializerMethodField()
    options = serializers.SerializerMethodField()
    has_variants = serializers.SerializerMethodField()
    min_price = serializers.SerializerMethodField()
    min_final_price = serializers.SerializerMethodField()
    price_varies = serializers.SerializerMethodField()
    installments = serializers.SerializerMethodField()

    class Meta:
        model = Product
        fields = (
            "id", "title", "slug", "brand", "category", "cover", "price", "final_price",
            "discount_percent", "has_discount", "discount_ends_at", "in_stock", "sold_count", "colors", "options", "option_title", "has_variants", "min_price", "min_final_price", "price_varies", "installments",
        )

    def _price_pairs(self, obj: Product) -> list[tuple[int, int]]:
        """(original, final) per variant currently in stock, or per variant when all are sold out; the product price without variants."""
        variants = list(obj.variants.all())
        options = [v for v in variants if v.stock > 0] or variants
        return [variant_prices(obj, v) for v in options] or [(obj.price, obj.final_price)]

    def get_min_price(self, obj: Product) -> int:
        return min(self._price_pairs(obj), key=lambda pair: pair[1])[0]

    def get_min_final_price(self, obj: Product) -> int:
        return min(final for _, final in self._price_pairs(obj))

    def get_price_varies(self, obj: Product) -> bool:
        return len({final for _, final in self._price_pairs(obj)}) > 1

    def get_installments(self, obj: Product) -> list[dict[str, object]]:
        """Credit offers for the cheapest unit of the product."""
        return self.installment_offers(self.get_min_final_price(obj))

    def get_colors(self, obj: Product) -> list[dict[str, str]]:
        """Swatches of the colors currently in stock, each once (empty for products without colors)."""
        swatches = {v.color_id: {"name": v.color.name, "hex_code": v.color.hex_code} for v in obj.variants.all() if v.color and v.stock > 0}
        return list(swatches.values())

    def get_options(self, obj: Product) -> list[str]:
        """Names of the varieties currently in stock, each once (empty for products without varieties)."""
        return list(dict.fromkeys(v.option_name for v in obj.variants.all() if v.option_name and v.stock > 0))

    def get_has_variants(self, obj: Product) -> bool:
        return bool(obj.variants.all())

    def get_cover(self, obj: Product) -> str | None:
        image = next(iter(obj.images.all()), None)
        request = self.context.get("request")
        if image is None:
            return None
        return request.build_absolute_uri(image.image.url) if request else image.image.url

    def get_discount_percent(self, obj: Product) -> int:
        return obj.discount_percent if obj.is_discounted else 0

    def get_discount_ends_at(self, obj: Product):
        return obj.discount_ends_at if obj.is_discounted else None

    def get_in_stock(self, obj: Product) -> bool:
        return obj.stock > 0


class ProductDetailSerializer(ProductListSerializer):
    """Full storefront product page data."""

    images = ProductImageSerializer(many=True)
    variants = serializers.SerializerMethodField()
    attributes = serializers.SerializerMethodField()
    breadcrumbs = serializers.SerializerMethodField()
    special_shipping = serializers.SerializerMethodField()

    class Meta(ProductListSerializer.Meta):
        fields = (
            *ProductListSerializer.Meta.fields, "sku", "short_description", "description", "insurance_cost",
            "is_returnable", "warranty_months", "warranty_info", "special_shipping", "stock", "images", "variants", "attributes", "breadcrumbs", "meta_title", "meta_description",
        )

    def get_special_shipping(self, obj: Product) -> dict[str, str | bool] | None:
        """The restricted shipping of this product with its explanation, or None for the default methods.

        `needs_coordination` means the cost is not shown on the site and is agreed on by phone.
        """
        if obj.shipping_mode == ShippingMode.TIPAX:
            return {"title": TIPAX_TITLE, "note": TIPAX_NOTE, "needs_coordination": False}
        if obj.shipping_mode == ShippingMode.FREIGHT_TIPAX:
            return {"title": FREIGHT_TIPAX_TITLE, "note": FREIGHT_TIPAX_NOTE, "needs_coordination": True}
        provider = obj.special_shipping_provider if obj.shipping_mode == ShippingMode.SPECIAL else None
        return {"title": provider.title, "note": provider.description, "needs_coordination": True} if provider else None

    def get_variants(self, obj: Product) -> list[dict]:
        return ProductVariantPublicSerializer(obj.variants.all(), many=True, context={**self.context, "product": obj}).data

    def get_attributes(self, obj: Product) -> list[dict]:
        rows = []
        for item in obj.attribute_values.select_related("attribute", "option"):
            kind = item.attribute.kind
            value = {
                "choice": item.option.value if item.option else None,
                "text": item.value_text,
                "number": float(item.value_number) if item.value_number is not None else None,
                "boolean": item.value_bool,
            }[kind]
            rows.append({"name": item.attribute.name, "slug": item.attribute.slug, "unit": item.attribute.unit, "value": value})
        return rows

    def get_breadcrumbs(self, obj: Product) -> list[dict[str, str]]:
        return breadcrumbs(obj.category)
