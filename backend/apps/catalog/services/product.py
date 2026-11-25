from typing import Any

from django.db import transaction

from apps.catalog.models import AttributeKind, Product, ProductAttributeValue


@transaction.atomic
def save_product(instance: Product | None, data: dict[str, Any], attributes: list[dict[str, Any]] | None) -> Product:
    """Create/update a product and replace its attribute values when provided."""
    product = instance or Product()
    for field, value in data.items():
        setattr(product, field, value)
    product.save()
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
