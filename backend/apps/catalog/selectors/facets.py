from typing import Any

from django.db.models import Count, Max, Min, Q, QuerySet

from apps.brands.models import Brand
from apps.catalog.models import AttributeDefinition, Product, ProductAttributeValue


def build_facets(products: QuerySet[Product], category_ids: list[int]) -> dict[str, Any]:
    """Describe available filters (brands, price range, attributes) for a product set."""
    ids = products.values("pk")
    price = products.aggregate(min=Min("final_price"), max=Max("final_price"))
    brands = (
        Brand.objects.filter(products__in=ids)
        .annotate(count=Count("products", filter=Q(products__in=ids)))
        .values("id", "name", "slug", "icon", "count")
    )
    attributes = AttributeDefinition.objects.filter(is_filterable=True).filter(
        Q(categories__isnull=True) | Q(categories__in=category_ids)
    ).distinct().prefetch_related("options")
    return {
        "price": price,
        "brands": list(brands),
        "attributes": [_attribute_facet(attribute, ids) for attribute in attributes],
    }


def _attribute_facet(attribute: AttributeDefinition, product_ids: QuerySet) -> dict[str, Any]:
    base = ProductAttributeValue.objects.filter(attribute=attribute, product__in=product_ids)
    facet: dict[str, Any] = {"slug": attribute.slug, "name": attribute.name, "kind": attribute.kind, "unit": attribute.unit}
    if attribute.kind == "choice":
        counts = dict(base.values_list("option__value").annotate(c=Count("id")))
        facet["options"] = [{"value": o.value, "count": counts.get(o.value, 0)} for o in attribute.options.all()]
    elif attribute.kind == "number":
        facet["range"] = base.aggregate(min=Min("value_number"), max=Max("value_number"))
    elif attribute.kind == "text":
        facet["options"] = [{"value": v, "count": c} for v, c in base.exclude(value_text="").values_list("value_text").annotate(c=Count("id"))]
    return facet
