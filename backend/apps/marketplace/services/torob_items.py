from typing import Any

from apps.catalog.models import Product, ProductVariant
from apps.catalog.selectors.products import variant_prices
from apps.marketplace.models import Marketplace
from apps.marketplace.services.items import attribute_value
from apps.marketplace.selectors.feed import categories_for
from apps.marketplace.selectors.torob import unit_id
from django.conf import settings

MAX_TITLE = 500
MAX_SHORT_DESC = 500
MAX_GUARANTEE = 200
VARIANT_PARAM = "variant"  # the storefront product page preselects this variant
COLOR_SPEC = "رنگ"
OPTION_SPEC = "تنوع"


def torob_page_url(slug: str, variant_id: int | None) -> str:
    """Address of one sellable unit. Torob adds its own tracking query."""
    url = f"{settings.FRONTEND_URL.rstrip('/')}/product/{slug}"
    return f"{url}?{VARIANT_PARAM}={variant_id}" if variant_id else url


def _spec_value(value: Any) -> str | int:
    if isinstance(value, bool):
        return "دارد" if value else "ندارد"
    if isinstance(value, float):
        return int(value) if value.is_integer() else str(value)
    return value if isinstance(value, int) else str(value)


def _price(toman: int, marketplace: Marketplace) -> int:
    """Torob prices are always Toman; only the marketplace markup applies."""
    return max(0, round(toman * (100 + marketplace.price_markup_percent) / 100))


def _variant_spec(product: Product, variant: ProductVariant) -> dict[str, str]:
    """What sets this variant apart from its siblings."""
    rows = {product.option_title or OPTION_SPEC: variant.option_name, COLOR_SPEC: variant.color_name}
    return {name: value for name, value in rows.items() if value}


def build_torob_item(product: Product, marketplace: Marketplace) -> dict[str, Any]:
    """One row of `torob_units` in Torob Product API v3 shape. Never includes cost price."""
    variant = next((v for v in product.variants.all() if v.pk == product.unit_variant), None)
    price, final_price = variant_prices(product, variant)
    base = settings.BACKEND_PUBLIC_URL.rstrip("/")
    in_stock = product.unit_stock > 0
    discounted = bool(product.is_discounted)
    spec = {}
    for item in product.attribute_values.all():
        value = attribute_value(item)
        if value not in (None, ""):
            spec[item.attribute.name[:200]] = _spec_value(value)
    if variant:
        spec.update(_variant_spec(product, variant))
    item: dict[str, Any] = {
        "page_unique": unit_id(product.pk, product.unit_variant),
        "page_url": torob_page_url(product.slug, product.unit_variant),
        "title": (f"{product.title} - {variant.label}" if variant else product.title)[:MAX_TITLE],
        "current_price": _price(final_price, marketplace) if in_stock else 0,
        "availability": in_stock,
        "category_name": " > ".join(categories_for(product))[:200],
        "image_links": [f"{base}{image.image.url}" for image in product.images.all()][:10],
        "spec": spec,
        "date_added": product.created_at.isoformat(),
        "date_updated": product.updated_at.isoformat(),
    }
    if product.short_description:
        item["subtitle"] = product.short_description[:MAX_TITLE]
        item["short_desc"] = product.short_description[:MAX_SHORT_DESC]
    if variant:
        item["product_group_id"] = str(product.pk)
    if product.warranty_info:
        item["guarantee"] = product.warranty_info[:MAX_GUARANTEE]
    if discounted and in_stock:
        item["old_price"] = _price(price, marketplace)
    return item
