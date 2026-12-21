from typing import Any

from apps.catalog.models import Product
from apps.marketplace.models import Marketplace
from apps.marketplace.services.items import attribute_value
from apps.marketplace.selectors.feed import categories_for
from django.conf import settings

MAX_TITLE = 500
MAX_SHORT_DESC = 500


def _spec_value(value: Any) -> str | int:
    if isinstance(value, bool):
        return "دارد" if value else "ندارد"
    if isinstance(value, float):
        return int(value) if value.is_integer() else str(value)
    return value if isinstance(value, int) else str(value)


def _price(toman: int, marketplace: Marketplace) -> int:
    """Torob prices are always Toman; only the marketplace markup applies."""
    return max(0, round(toman * (100 + marketplace.price_markup_percent) / 100))


def build_torob_item(product: Product, marketplace: Marketplace) -> dict[str, Any]:
    """One product in Torob Product API v3 shape. Never includes cost price."""
    base = settings.BACKEND_PUBLIC_URL.rstrip("/")
    in_stock = product.stock > 0
    discounted = bool(product.is_discounted)
    spec = {}
    for item in product.attribute_values.all():
        value = attribute_value(item)
        if value not in (None, ""):
            spec[item.attribute.name[:200]] = _spec_value(value)
    item: dict[str, Any] = {
        "page_unique": str(product.pk),
        "page_url": f"{settings.FRONTEND_URL.rstrip('/')}/product/{product.slug}",  # Torob adds its own tracking query
        "title": product.title[:MAX_TITLE],
        "current_price": _price(product.final_price, marketplace) if in_stock else 0,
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
    if discounted and in_stock:
        item["old_price"] = _price(product.price, marketplace)
    return item
