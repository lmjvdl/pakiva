from typing import Any

from django.db.models import F, Sum

from apps.catalog.models import Product, ProductVariant


def recompute_stock(product: Product) -> None:
    """Make Product.stock the sum of its variants (no-op for products without colors)."""
    if not product.variants.exists():
        return
    total = product.variants.aggregate(total=Sum("stock"))["total"] or 0
    Product.objects.filter(pk=product.pk).update(stock=total)
    product.stock = total


def sync_variants(product: Product, rows: list[dict[str, Any]]) -> None:
    """Upsert the product's color variants to match `rows`; variants not listed are removed.

    Existing rows are updated in place so carts and orders keep pointing at them.
    """
    wanted = {row["color"].pk: (index, row["stock"]) for index, row in enumerate(rows)}
    product.variants.exclude(color_id__in=wanted).delete()
    existing = {variant.color_id: variant for variant in product.variants.all()}
    for color_id, (index, stock) in wanted.items():
        variant = existing.get(color_id)
        if variant is None:
            ProductVariant.objects.create(product=product, color_id=color_id, stock=stock, sort_order=index)
        elif (variant.stock, variant.sort_order) != (stock, index):
            ProductVariant.objects.filter(pk=variant.pk).update(stock=stock, sort_order=index)
    recompute_stock(product)


def adjust_stock(product_id: int, variant_id: int | None, delta: int) -> None:
    """Add `delta` (negative to reserve) to the sellable unit's stock, keeping the product total in sync."""
    if variant_id is not None:
        ProductVariant.objects.filter(pk=variant_id).update(stock=F("stock") + delta)
    Product.objects.filter(pk=product_id).update(stock=F("stock") + delta)
