"""Material and thickness rows of the TV screen protectors, which follow from the sheet they are made of."""
from decimal import Decimal
from typing import Any

from django.db.models import Q

MATERIAL, THICKNESS, MILLIMETER = "متریال", "ضخامت", "میلی‌متر"
# Spellings of the sheet in a product title -> its material and thickness.
SHEETS: dict[tuple[str, ...], tuple[str, Decimal]] = {
    ("kumiko", "کومیکو"): ("ژاپن", Decimal("2")),
    ("marise", "maris", "ماریس"): ("توکیو", Decimal("1.8")),
}
PROTECTOR = "محافظ صفحه"
MATERIAL_SLUG, THICKNESS_SLUG = "sheet-material", "sheet-thickness"


def add_protector_specs(definitions: Any, products: Any, values: Any) -> int:
    """Set both rows on every protector of a known sheet; returns how many products were completed."""
    material = _definition(definitions, MATERIAL, MATERIAL_SLUG, "text", "")
    thickness = _definition(definitions, THICKNESS, THICKNESS_SLUG, "number", MILLIMETER)
    done = 0
    for spellings, (origin, millimeters) in SHEETS.items():
        named = Q()
        for spelling in spellings:
            named |= Q(title__icontains=spelling)
        for product in products.filter(named, title__contains=PROTECTOR):
            values.update_or_create(product=product, attribute=material, defaults={"value_text": origin})
            values.update_or_create(product=product, attribute=thickness, defaults={"value_number": millimeters})
            for attribute in (material, thickness):
                attribute.categories.add(product.category_id)
            done += 1
    return done


def rename_protector_specs(definitions: Any, products: Any, values: Any) -> int:
    """Move rows that were filed under older attributes with the same slugs to the ones named material and thickness."""
    misfiled = definitions.filter(slug__in=(MATERIAL_SLUG, THICKNESS_SLUG)).exclude(name__in=(MATERIAL, THICKNESS))
    sheets = Q()
    for spelling in (spelling for spellings in SHEETS for spelling in spellings):
        sheets |= Q(product__title__icontains=spelling)
    values.filter(sheets, attribute__in=misfiled, product__title__contains=PROTECTOR).delete()
    return add_protector_specs(definitions, products, values)


def _definition(definitions: Any, name: str, slug: str, kind: str, unit: str) -> Any:
    found = definitions.filter(name=name, kind=kind, unit=unit).first()
    if found:
        return found
    base, number = slug, 2
    while definitions.filter(slug=slug).exists():
        slug, number = f"{base}-{number}", number + 1
    return definitions.create(name=name, slug=slug, kind=kind, unit=unit, is_filterable=False)
