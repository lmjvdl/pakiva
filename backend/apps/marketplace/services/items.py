from typing import Any
from urllib.parse import urlencode

from django.conf import settings

from apps.catalog.models import AttributeKind, Product
from apps.common.money import toman_to_rial
from apps.marketplace.models import Marketplace, PriceUnit
from apps.marketplace.selectors.feed import categories_for


def convert_price(toman: int, marketplace: Marketplace) -> int:
    """Apply the marketplace markup, then convert to its price unit (Rial = Toman x 10)."""
    adjusted = toman * (100 + marketplace.price_markup_percent) / 100
    value = round(adjusted)
    return toman_to_rial(value) if marketplace.price_unit == PriceUnit.RIAL else value


def product_url(product: Product, marketplace: Marketplace) -> str:
    base = f"{settings.FRONTEND_URL.rstrip('/')}/product/{product.slug}"
    query = {"utm_source": marketplace.utm_source or marketplace.slug, "utm_medium": marketplace.utm_medium, "utm_campaign": "feed"}
    return f"{base}?{urlencode(query)}"


def _attribute_value(item) -> Any:
    kind = item.attribute.kind
    if kind == AttributeKind.CHOICE:
        return item.option.value if item.option else None
    if kind == AttributeKind.NUMBER:
        return float(item.value_number) if item.value_number is not None else None
    if kind == AttributeKind.BOOLEAN:
        return item.value_bool
    return item.value_text


def build_item(product: Product, marketplace: Marketplace) -> dict[str, Any]:
    """One product in the neutral feed shape every output format is rendered from (never includes cost price)."""
    images = [f"{settings.BACKEND_PUBLIC_URL.rstrip('/')}{image.image.url}" for image in product.images.all()]
    discounted = bool(product.is_discounted)
    return {
        "page_unique": str(product.pk),
        "product_id": product.sku,
        "title": product.title,
        "subtitle": product.short_description,
        "page_url": product_url(product, marketplace),
        "current_price": convert_price(product.final_price, marketplace),
        "old_price": convert_price(product.price, marketplace) if discounted else None,
        "currency": "IRT" if marketplace.price_unit == PriceUnit.TOMAN else "IRR",
        "availability": "instock" if product.stock > 0 else "outofstock",
        "stock": product.stock,
        "brand": product.brand.name,
        "category_name": product.category.name,
        "category_path": " > ".join(categories_for(product)),
        "image_link": images[0] if images else "",
        "images": images,
        "short_desc": product.short_description or product.description[:300],
        "spec": {i.attribute.name: _attribute_value(i) for i in product.attribute_values.all() if _attribute_value(i) not in (None, "")},
        "weight_grams": product.weight_grams,
        "date_updated": product.updated_at.isoformat(),
    }
