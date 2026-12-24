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


def add_protector_specs(definitions: Any, products: Any, values: Any) -> int:
    """Set both rows on every protector of a known sheet; returns how many products were completed."""
    material = _definition(definitions, MATERIAL, "sheet-material", "text", "")
    thickness = _definition(definitions, THICKNESS, "sheet-thickness", "number", MILLIMETER)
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


def _definition(definitions: Any, name: str, slug: str, kind: str, unit: str) -> Any:
    found = definitions.filter(name=name, kind=kind, unit=unit).first()
    return found or definitions.get_or_create(slug=slug, defaults={"name": name, "kind": kind, "unit": unit, "is_filterable": False})[0]
