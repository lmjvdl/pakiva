from typing import Any

from django.db import transaction

from apps.accounts.models import User
from apps.alerts.services.alerts import notify_price_drop
from apps.catalog.models import AttributeKind, Product, ProductAttributeValue, ProductImage, ProductImageKind
from apps.catalog.services.variant import recompute_stock, sync_variants
from apps.inventory.models import MovementKind
from apps.inventory.services.stock import set_stock


@transaction.atomic
def save_product(
    instance: Product | None,
    data: dict[str, Any],
    attributes: list[dict[str, Any]] | None,
    variants: list[dict[str, Any]] | None = None,
    actor: User | None = None,
) -> Product:
    """Create/update a product; replaces attribute values and color variants when provided.

    A product with color variants owns no free-standing stock: its stock is always the variants' sum.
    Stock is never written with the other fields: it goes through the inventory ledger, so a stale
    form value cannot overwrite units sold in the meantime.
    """
    fields = {name: value for name, value in data.items() if name != "stock"}
    stock = data.get("stock")
    product = instance or Product()
    for field, value in fields.items():
        setattr(product, field, value)
    if instance is None:
        product.save()
    else:
        product.save(update_fields=[*fields, "updated_at"])
    if variants is not None:
        sync_variants(product, variants, actor)
    else:
        recompute_stock(product)
    if stock is not None and not product.variants.exists():
        kind = MovementKind.INITIAL if instance is None else MovementKind.MANUAL_EDIT
        set_stock(product_id=product.pk, quantity=stock, kind=kind, actor=actor)
    if attributes is not None:
        product.attribute_values.all().delete()
        ProductAttributeValue.objects.bulk_create(
            ProductAttributeValue(product=product, **_clean_value(item)) for item in attributes
        )
    from apps.catalog.selectors.products import with_pricing

    transaction.on_commit(lambda: notify_price_drop(product.pk))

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


@transaction.atomic
def set_cover_image(image: ProductImage) -> None:
    """Make a journal image the product cover by renumbering the journal gallery with it first."""
    siblings = ProductImage.objects.filter(product=image.product_id, kind=ProductImageKind.JOURNAL).exclude(pk=image.pk)
    ordered = [image, *siblings]
    for position, item in enumerate(ordered):
        item.sort_order = position
    ProductImage.objects.bulk_update(ordered, ["sort_order"])
