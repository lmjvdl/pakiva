import secrets
from typing import Any

from django.db import transaction
from django.utils import timezone

from apps.accounts.models import User
from apps.brands.models import Brand
from apps.catalog.models import Category, Product, ProductVariant
from apps.common.exceptions import DomainError
from apps.inventory import messages
from apps.inventory.models import MovementKind, Stocktake, StocktakeLine, StocktakeStatus
from apps.inventory.services.stock import change_stock, is_existing_unit


def _new_number() -> str:
    while True:
        number = f"ST{secrets.randbelow(10**7):07d}"
        if not Stocktake.objects.filter(number=number).exists():
            return number


def _countable_lines(category: Category | None, brand: Brand | None) -> list[dict[str, Any]]:
    """One row per sellable unit: a plain product, or each variant of a product that has them."""
    products = Product.objects.prefetch_related("variants__color").order_by("title")
    if category:
        products = products.filter(category__path__startswith=category.path)
    if brand:
        products = products.filter(brand=brand)
    rows: list[dict[str, Any]] = []
    for product in products:
        variants = list(product.variants.all())
        if not variants:
            rows.append({"product": product, "variant": None, "product_title": product.title, "sku": product.sku, "expected": product.stock})
        rows.extend(
            {"product": product, "variant": v, "product_title": product.title, "sku": product.sku, "option_name": v.option_name, "color_name": v.color_name, "expected": v.stock}
            for v in variants
        )
    return rows


@transaction.atomic
def start_stocktake(
    *, title: str = "", note: str = "", category: Category | None = None, brand: Brand | None = None, user: User | None = None,
) -> Stocktake:
    """Freeze the expected stock of every unit in scope and open a counting session."""
    rows = _countable_lines(category, brand)
    if not rows:
        raise DomainError(messages.STOCKTAKE_NOTHING_TO_COUNT)
    stocktake = Stocktake.objects.create(number=_new_number(), title=title, note=note, created_by=user)
    StocktakeLine.objects.bulk_create(StocktakeLine(stocktake=stocktake, **row) for row in rows)
    return stocktake


def _open_locked(stocktake: Stocktake) -> Stocktake:
    locked = Stocktake.objects.select_for_update().get(pk=stocktake.pk)
    if locked.status != StocktakeStatus.OPEN:
        raise DomainError(messages.STOCKTAKE_ONLY_OPEN)
    return locked


@transaction.atomic
def save_counts(stocktake: Stocktake, counts: list[dict[str, Any]]) -> int:
    """Record counted quantities (None clears a count). Returns how many lines were updated."""
    stocktake = _open_locked(stocktake)
    lines = {line.pk: line for line in stocktake.lines.filter(pk__in=[row["line"] for row in counts])}
    if len(lines) != len({row["line"] for row in counts}):
        raise DomainError(messages.STOCKTAKE_LINE_UNKNOWN)
    for row in counts:
        lines[row["line"]].counted = row["counted"]
    StocktakeLine.objects.bulk_update(lines.values(), ["counted"])
    return len(lines)


@transaction.atomic
def apply_stocktake(stocktake: Stocktake, user: User | None) -> Stocktake:
    """Book each counted difference (counted - expected) as a movement and close the session.

    The difference, not the absolute count, is applied to the live stock so sales that happened
    while counting are kept. Lines without a count are left alone; stock never goes below zero.
    """
    stocktake = _open_locked(stocktake)
    for line in stocktake.lines.exclude(counted=None).select_related("product", "variant"):
        if not is_existing_unit(line.product_id, line.variant_id, line.variant_label):
            continue
        current = ProductVariant.objects.get(pk=line.variant_id).stock if line.variant_id else Product.objects.get(pk=line.product_id).stock
        delta = max(line.counted - line.expected, -current)
        if delta:
            change_stock(
                product_id=line.product_id, variant_id=line.variant_id, delta=delta, kind=MovementKind.STOCKTAKE, actor=user,
                reference=stocktake.number, note=stocktake.title,
            )
    stocktake.status, stocktake.applied_at = StocktakeStatus.APPLIED, timezone.now()
    stocktake.save(update_fields=["status", "applied_at", "updated_at"])
    return stocktake


@transaction.atomic
def cancel_stocktake(stocktake: Stocktake) -> Stocktake:
    stocktake = _open_locked(stocktake)
    stocktake.status = StocktakeStatus.CANCELLED
    stocktake.save(update_fields=["status", "updated_at"])
    return stocktake
