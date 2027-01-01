from collections import Counter, defaultdict
from collections.abc import Mapping
from decimal import Decimal, InvalidOperation
from typing import Any

from django.db.models import QuerySet

from apps.brands.models import Brand
from apps.catalog.models import AttributeDefinition, AttributeKind, Color, Product, ProductAttributeValue, ProductVariant
from apps.utils.helper_functions import normalize_persian

ATTR_PREFIX = "attr."
TRUE_VALUES = frozenset({"1", "true", "yes"})
MAX_TEXT_OPTIONS = 40

Members = dict[str, set[int]]


class _Selection:
    """Products matching each active filter, so a group can be counted under every filter but its own."""

    def __init__(self, context: set[int]) -> None:
        self._context = context
        self._matched: dict[str, set[int]] = {}

    def add(self, key: str, matched: set[int]) -> None:
        self._matched[key] = self._matched.get(key, self._context) & matched

    def without(self, key: str) -> set[int]:
        return self._context.intersection(*(ids for name, ids in self._matched.items() if name != key))


def _csv(params: Mapping[str, str], key: str) -> set[str]:
    return {item for item in params.get(key, "").split(",") if item}


def _decimal(params: Mapping[str, str], key: str) -> Decimal | None:
    try:
        number = Decimal(params.get(key, ""))
    except InvalidOperation:
        return None
    return number if number.is_finite() else None


def _within(values: Mapping[int, Any], low: Decimal | None, high: Decimal | None) -> set[int]:
    return {pk for pk, value in values.items() if (low is None or value >= low) and (high is None or value <= high)}


def _union(members: Members, chosen: set[str]) -> set[int]:
    return set().union(*(members.get(value, set()) for value in chosen))


def _range(values: Mapping[int, Any], ids: set[int]) -> dict[str, Any]:
    found = [value for pk, value in values.items() if pk in ids]
    return {"min": min(found, default=None), "max": max(found, default=None)}


def _options(members: Members, ids: set[int]) -> list[dict[str, Any]]:
    return [{"value": value, "count": len(products & ids)} for value, products in members.items()]


def build_facets(products: QuerySet[Product], params: Mapping[str, str]) -> dict[str, Any]:
    """Filters that exist for a product set (brands, colors, price, attributes), with live counts.

    `products` is the page's own set (category and search applied); `params` are the filters chosen on top of it. Each
    group is counted under all the other filters, so picking one value never hides its alternatives. Only values that
    some product of the set has are listed. The number of queries does not grow with the number of filters.
    """
    rows = list(products.values_list("pk", "brand_id", "final_price", "stock", "is_discounted"))
    selection = _Selection({row[0] for row in rows})
    prices = {row[0]: row[2] for row in rows}
    ids = products.order_by().values("pk")

    brands = list(Brand.objects.filter(products__in=ids).distinct().values("id", "name", "slug", "icon"))
    brand_slugs = {brand["id"]: brand["slug"] for brand in brands}
    brand_members: Members = defaultdict(set)
    for pk, brand_id, *_ in rows:
        if brand_id in brand_slugs:
            brand_members[brand_slugs[brand_id]].add(pk)
    color_members: Members = defaultdict(set)
    for pk, color_id in ProductVariant.objects.filter(product__in=ids, stock__gt=0, color__isnull=False).values_list("product_id", "color_id"):
        color_members[str(color_id)].add(pk)

    for key, members in (("brand", brand_members), ("color", color_members)):
        if chosen := _csv(params, key):
            selection.add(key, _union(members, chosen))
    if params.get("in_stock", "").lower() in TRUE_VALUES:
        selection.add("in_stock", {row[0] for row in rows if row[3] > 0})
    if params.get("has_discount", "").lower() in TRUE_VALUES:
        selection.add("has_discount", {row[0] for row in rows if row[4]})
    low, high = _decimal(params, "min_price"), _decimal(params, "max_price")
    if low is not None or high is not None:
        selection.add("price", _within(prices, low, high))
    attributes = _attribute_groups(ids, params, selection)

    brand_ids, color_ids = selection.without("brand"), selection.without("color")
    return {
        "price": _range(prices, selection.without("price")),
        "brands": [{**brand, "count": len(brand_members[brand["slug"]] & brand_ids)} for brand in brands],
        "colors": [
            {**color, "count": len(color_members[str(color["id"])] & color_ids)}
            for color in Color.objects.filter(pk__in=[int(pk) for pk in color_members]).values("id", "name", "hex_code")
        ],
        "attributes": [_attribute_facet(attribute, values, selection) for attribute, values in attributes],
    }


def _attribute_groups(ids: QuerySet, params: Mapping[str, str], selection: _Selection) -> list[tuple[AttributeDefinition, Any]]:
    """Filterable attributes the products really have, most widely filled first; active ones are added to the selection."""
    numbers: dict[int, dict[int, Decimal]] = defaultdict(dict)
    members: dict[int, Members] = defaultdict(lambda: defaultdict(set))
    coverage: Counter[int] = Counter()
    found = ProductAttributeValue.objects.filter(product__in=ids, attribute__is_filterable=True)
    for pk, attribute, option, text, number, flag in found.values_list("product_id", "attribute_id", "option__value", "value_text", "value_number", "value_bool"):
        coverage[attribute] += 1
        if number is not None:
            numbers[attribute][pk] = number
        elif flag is not None:
            members[attribute][str(flag).lower()].add(pk)
        elif option or text:
            members[attribute][option or text].add(pk)

    groups: list[tuple[AttributeDefinition, Any]] = []
    for attribute in AttributeDefinition.objects.filter(pk__in=coverage).prefetch_related("options"):
        key = f"{ATTR_PREFIX}{attribute.slug}"
        if attribute.kind == AttributeKind.NUMBER:
            values: Any = numbers[attribute.pk]
            low, high = _decimal(params, f"{key}.min"), _decimal(params, f"{key}.max")
            active = low is not None or high is not None
            if active:
                selection.add(key, _within(values, low, high))
            useful = len(set(values.values())) > 1
        else:
            values = _ordered(attribute, members[attribute.pk])
            chosen = {normalize_persian(value) for value in _csv(params, key)}
            active = bool(chosen)
            if active:
                selection.add(key, _union(values, chosen))
            useful = bool(values.get("true")) if attribute.kind == AttributeKind.BOOLEAN else 0 < len(values) <= MAX_TEXT_OPTIONS or attribute.kind == AttributeKind.CHOICE
        if useful or active:
            groups.append((attribute, values))
    return sorted(groups, key=lambda group: -coverage[group[0].pk])


def _ordered(attribute: AttributeDefinition, members: Members) -> Members:
    """Choice values in the order staff gave them; free text by how common it is."""
    if attribute.kind == AttributeKind.CHOICE:
        return {option.value: members[option.value] for option in attribute.options.all() if option.value in members}
    return dict(sorted(members.items(), key=lambda item: (-len(item[1]), item[0])))


def _attribute_facet(attribute: AttributeDefinition, values: Any, selection: _Selection) -> dict[str, Any]:
    ids = selection.without(f"{ATTR_PREFIX}{attribute.slug}")
    facet: dict[str, Any] = {"slug": attribute.slug, "name": attribute.name, "kind": attribute.kind, "unit": attribute.unit}
    if attribute.kind == AttributeKind.NUMBER:
        return {**facet, "range": _range(values, ids)}
    if attribute.kind == AttributeKind.BOOLEAN:
        return {**facet, "count": len(values.get("true", set()) & ids)}
    return {**facet, "options": _options(values, ids)}
