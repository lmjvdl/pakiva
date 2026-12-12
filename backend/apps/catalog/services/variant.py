from typing import Any

from django.db.models import Sum

from apps.accounts.models import User
from apps.catalog.models import Product, ProductVariant
from apps.inventory.models import MovementKind
from apps.inventory.services.stock import set_stock


def recompute_stock(product: Product) -> None:
    """Make Product.stock the sum of its variants (no-op for products without colors)."""
    if not product.variants.exists():
        return
    total = product.variants.aggregate(total=Sum("stock"))["total"] or 0
    Product.objects.filter(pk=product.pk).update(stock=total)
    product.stock = total


def sync_variants(product: Product, rows: list[dict[str, Any]], actor: User | None = None) -> None:
    """Upsert the product's color variants to match `rows`; variants not listed are removed.

    Existing rows are updated in place so carts and orders keep pointing at them. Every stock
    change goes through the inventory ledger.
    """
    wanted = {row["color"].pk: (index, row["stock"], row.get("price_delta", 0), row.get("cost_delta", 0)) for index, row in enumerate(rows)}
    for variant in product.variants.exclude(color_id__in=wanted):
        set_stock(product_id=product.pk, variant_id=variant.pk, quantity=0, actor=actor, note="حذف رنگ")
        variant.delete()
    existing = {variant.color_id: variant for variant in product.variants.all()}
    for color_id, (index, stock, price_delta, cost_delta) in wanted.items():
        variant = existing.get(color_id)
        if variant is None:
            variant = ProductVariant.objects.create(product=product, color_id=color_id, stock=0, price_delta=price_delta, cost_delta=cost_delta, sort_order=index)
            kind = MovementKind.INITIAL
        else:
            if (variant.sort_order, variant.price_delta, variant.cost_delta) != (index, price_delta, cost_delta):
                ProductVariant.objects.filter(pk=variant.pk).update(sort_order=index, price_delta=price_delta, cost_delta=cost_delta)
            kind = MovementKind.MANUAL_EDIT
        set_stock(product_id=product.pk, variant_id=variant.pk, quantity=stock, kind=kind, actor=actor)
    recompute_stock(product)
