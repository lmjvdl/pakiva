from typing import Any

from django.db import transaction
from django.db.models import Sum

from apps.catalog.models import Product, ProductVariant
from apps.catalog.services.variant import recompute_stock
from apps.inventory.models import MovementKind, StockMovement

NOTE = "اصلاح ناهمخوانی موجودی با دفتر حرکات"


def _ledger(**filters: Any) -> int:
    return StockMovement.objects.filter(**filters).aggregate(total=Sum("delta"))["total"] or 0


def find_mismatches() -> list[dict[str, Any]]:
    """Units whose stock counter disagrees with the sum of their ledger movements.

    A product with variants is also checked against the sum of its variants, since its own counter is derived.
    """
    rows: list[dict[str, Any]] = []
    for variant in ProductVariant.objects.select_related("product", "color"):
        ledger = _ledger(variant=variant)
        if variant.stock != ledger:
            rows.append(_row(variant.product, variant, variant.stock, ledger))
    for product in Product.objects.prefetch_related("variants"):
        variants = list(product.variants.all())
        ledger = _ledger(product=product)
        derived_total_off = bool(variants) and product.stock != sum(v.stock for v in variants)
        if derived_total_off or product.stock != ledger:
            rows.append(_row(product, None, product.stock, ledger))
    return rows


def _row(product: Product, variant: ProductVariant | None, stock: int, ledger: int) -> dict[str, Any]:
    return {
        "product": product.pk, "variant": variant.pk if variant else None, "title": product.title, "sku": product.sku,
        "option_name": variant.option_name if variant else "", "color_name": variant.color_name if variant else "", "variant_label": variant.label if variant else "", "stock": stock, "ledger": ledger, "difference": stock - ledger,
    }


def _book(product: Product, variant: ProductVariant | None, stock: int, ledger: int) -> None:
    """Add the missing movement to the ledger; counters are left untouched because they match what was sold."""
    StockMovement.objects.create(
        product=product, variant=variant, product_title=product.title, sku=product.sku, option_name=variant.option_name if variant else "", color_name=variant.color_name if variant else "",
        kind=MovementKind.RECONCILIATION, delta=stock - ledger, balance_after=stock, note=NOTE,
    )


@transaction.atomic
def fix_mismatches() -> int:
    """Make the ledger agree with the counters (variants first, then the derived product totals).

    Returns how many mismatches were found and corrected.
    """
    found = len(find_mismatches())
    for variant in ProductVariant.objects.select_for_update(of=("self",)).select_related("product", "color"):
        ledger = _ledger(variant=variant)
        if variant.stock != ledger:
            _book(variant.product, variant, variant.stock, ledger)
    for product in Product.objects.select_for_update():
        recompute_stock(product)
        ledger = _ledger(product=product)
        if product.stock != ledger:
            _book(product, None, product.stock, ledger)
    return found
