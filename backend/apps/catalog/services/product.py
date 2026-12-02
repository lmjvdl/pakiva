from typing import Any

from django.db import transaction

from apps.catalog.models import AttributeKind, Product, ProductAttributeValue
from apps.catalog.services.variant import recompute_stock, sync_variants


@transaction.atomic
def save_product(
    instance: Product | None,
    data: dict[str, Any],
    attributes: list[dict[str, Any]] | None,
    variants: list[dict[str, Any]] | None = None,
) -> Product:
    """Create/update a product; replaces attribute values and color variants when provided.

    A product with color variants owns no free-standing stock: its stock is always the variants' sum.
    """
    product = instance or Product()
    for field, value in data.items():
        setattr(product, field, value)
    product.save()
    if variants is not None:
        sync_variants(product, variants)
    else:
        recompute_stock(product)
    if attributes is not None:
        product.attribute_values.all().delete()
        ProductAttributeValue.objects.bulk_create(
            ProductAttributeValue(product=product, **_clean_value(item)) for item in attributes
        )
    from apps.catalog.selectors.products import with_pricing

    return with_pricing(Product.objects.filter(pk=product.pk)).get()


def _clean_value(item: dict[str, Any]) -> dict[str, Any]:
    """Keep only the column matching the attribute kind."""
    attribute = item["attribute"]
    kinds = {
        AttributeKind.CHOICE: "option",
        AttributeKind.TEXT: "value_text",
        AttributeKind.NUMBER: "value_number",
        AttributeKind.BOOLEAN: "value_bool",
    }
    column = kinds[attribute.kind]
    return {"attribute": attribute, column: item[column]}
