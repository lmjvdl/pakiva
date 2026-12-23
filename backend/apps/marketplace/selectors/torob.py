import re
from collections.abc import Iterable

from django.db.models import F, Q, QuerySet
from django.db.models.functions import Coalesce

from apps.catalog.models import Product
from apps.marketplace.models import Marketplace
from apps.marketplace.selectors.feed import feed_products

UNIT_ID = re.compile(r"([0-9]{1,18})(?:_([0-9]{1,18}))?")


def unit_id(product_id: int, variant_id: int | None) -> str:
    """Torob's `page_unique`: the product id, plus the variant id for products sold in variants."""
    return f"{product_id}_{variant_id}" if variant_id else str(product_id)


def parse_unit_id(value: str) -> tuple[int, int | None] | None:
    match = UNIT_ID.fullmatch(value)
    return (int(match[1]), int(match[2]) if match[2] else None) if match else None


def torob_units(marketplace: Marketplace) -> QuerySet[Product]:
    """One row per sellable unit: a product repeats for each of its variants, whose id is in `unit_variant` (None without variants)."""
    units = feed_products(marketplace).annotate(unit_variant=F("variants__pk"), unit_stock=Coalesce(F("variants__stock"), F("stock")))
    if not marketplace.include_out_of_stock:
        units = units.filter(unit_stock__gt=max(marketplace.min_stock - 1, 0))
    return units.order_by("-id", "-unit_variant")


def units_after(units: QuerySet[Product], cursor: tuple[int, int | None]) -> QuerySet[Product]:
    """The units that follow `cursor` in descending id order."""
    product_id, variant_id = cursor
    rest = Q(pk__lt=product_id)
    return units.filter(rest | Q(pk=product_id, unit_variant__lt=variant_id) if variant_id else rest)


def all_unit_ids() -> list[str]:
    """`page_unique` of every unit of every product, listed or not."""
    return [unit_id(*row) for row in Product.objects.order_by("pk").values_list("pk", "variants__pk")]


def default_variant_id(product: Product) -> int | None:
    """The variant the product page opens with: the first one in stock, else the first one."""
    variants = list(product.variants.all())
    chosen = next((variant for variant in variants if variant.stock > 0), variants[0] if variants else None)
    return chosen.pk if chosen else None


def units_by_id(units: QuerySet[Product], ids: Iterable[str]) -> list[Product]:
    wanted = {parsed for parsed in map(parse_unit_id, ids) if parsed}
    return [unit for unit in units.filter(pk__in={product_id for product_id, _ in wanted}) if (unit.pk, unit.unit_variant) in wanted]


def units_by_page(units: QuerySet[Product], pages: Iterable[tuple[str, str | None]]) -> list[Product]:
    """Units behind (slug, variant id) pairs; a page address without a variant means the variant it opens with."""
    wanted = set(pages)
    return [
        unit
        for unit in units.filter(slug__in={slug for slug, _ in wanted})
        if (unit.slug, str(unit.unit_variant)) in wanted or ((unit.slug, None) in wanted and unit.unit_variant == default_variant_id(unit))
    ]
