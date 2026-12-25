from typing import Any

from django.db.models import ProtectedError, Sum

from apps.accounts.models import User
from apps.catalog.models import Product, ProductVariant
from apps.common import messages
from apps.common.exceptions import DomainError
from apps.inventory.models import MovementKind
from apps.inventory.services.stock import change_stock, set_stock

REMOVED_NOTE = "حذف تنوع یا رنگ"
VariantKey = tuple[str, int | None]


def variant_key(row: dict[str, Any]) -> VariantKey:
    """What makes a variant unique inside its product: variety name and color."""
    return row.get("option_name", ""), row["color"].pk if row.get("color") else None


def recompute_stock(product: Product) -> None:
    """Make Product.stock the sum of its variants (no-op for products without variants)."""
    if not product.variants.exists():
        return
    total = product.variants.aggregate(total=Sum("stock"))["total"] or 0
    Product.objects.filter(pk=product.pk).update(stock=total)
    product.stock = total


def _match_existing(product: Product, rows: list[dict[str, Any]]) -> tuple[list[ProductVariant | None], list[ProductVariant]]:
    """The current variant behind each row (same variety and color first, then the sent id) and the variants no row claims."""
    left = {(variant.option_name, variant.color_id): variant for variant in product.variants.all()}
    matched = [left.pop(variant_key(row), None) for row in rows]
    by_id = {variant.pk: variant for variant in left.values()}
    matched = [variant or by_id.pop(row.get("id"), None) for variant, row in zip(matched, rows, strict=True)]
    return matched, list(by_id.values())


def _reclassify(product: Product, units_by_variant: list[tuple[int | None, int]], total: int, sign: int, actor: User | None) -> None:
    """Take `total` units out of (sign -1) or put them into (sign 1) the given units, in order."""
    for variant_id, units in units_by_variant:
        step = min(units, total)
        if step:
            change_stock(product_id=product.pk, variant_id=variant_id, delta=sign * step, kind=MovementKind.RECLASSIFY, actor=actor)
            total -= step


def _release_undivided_stock(product: Product, wanted: int, actor: User | None) -> int:
    """Before a product's first variants are created, hand its own stock over; returns the units to spread over them.

    Cart lines without a variant can no longer be bought, so they are dropped.
    """
    from apps.cart.models import CartItem

    CartItem.objects.filter(product=product, variant=None).delete()
    moving = min(product.stock, wanted)
    if product.stock > moving:
        set_stock(product_id=product.pk, quantity=moving, actor=actor)
    _reclassify(product, [(None, moving)], moving, -1, actor)
    return moving


def sync_variants(product: Product, rows: list[dict[str, Any]], actor: User | None = None) -> None:
    """Upsert the product's variants to match `rows`; variants not listed are removed.

    Existing rows are updated in place so carts and orders keep pointing at them. Every stock change goes
    through the inventory ledger; units that only move from an existing unit to a new variant are booked as
    `RECLASSIFY`, because dividing goods neither gains nor loses any and must not reach the accounts or alerts.
    """
    product.stock = Product.objects.select_for_update().get(pk=product.pk).stock  # every stock change locks the product first
    matched, dropped = _match_existing(product, rows)
    first_split = bool(rows) and not dropped and not any(matched)
    moving = _release_undivided_stock(product, sum(row["stock"] for row in rows), actor) if first_split else 0

    variants: list[ProductVariant] = []
    for index, (row, old) in enumerate(zip(rows, matched, strict=True)):
        option_name, color_id = variant_key(row)
        fields = {"option_name": option_name, "color_id": color_id, "price_delta": row.get("price_delta", 0), "sort_order": index}
        if old is None or "cost_delta" in row:  # staff who may not see purchase prices send none; the stored one stays
            fields["cost_delta"] = row.get("cost_delta", 0)
        if old is None:
            variants.append(ProductVariant.objects.create(product=product, stock=0, **fields))
        else:
            ProductVariant.objects.filter(pk=old.pk).update(**fields)
            variants.append(old)

    added = [(variant.pk, row["stock"]) for variant, row, old in zip(variants, rows, matched, strict=True) if old is None]
    if not first_split:
        shrinking = [(old.pk, old.stock - row["stock"]) for old, row in zip(matched, rows, strict=True) if old and old.stock > row["stock"]]
        sources = [*((variant.pk, variant.stock) for variant in dropped), *shrinking]
        moving = min(sum(units for _, units in sources), sum(units for _, units in added))
        _reclassify(product, sources, moving, -1, actor)
    _reclassify(product, added, moving, 1, actor)

    for variant in dropped:
        set_stock(product_id=product.pk, variant_id=variant.pk, quantity=0, actor=actor, note=REMOVED_NOTE)
        try:
            variant.delete()
        except ProtectedError as error:
            raise DomainError(messages.VARIANT_IN_RECEIPT.format(name=variant.label)) from error
    for variant, row, old in zip(variants, rows, matched, strict=True):
        kind = MovementKind.INITIAL if old is None else MovementKind.MANUAL_EDIT
        set_stock(product_id=product.pk, variant_id=variant.pk, quantity=row["stock"], kind=kind, actor=actor)
    recompute_stock(product)
