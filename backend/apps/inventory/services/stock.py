from django.conf import settings
from django.db import transaction
from django.db.models import F

from apps.accounting.posting.stock import is_postable_kind, post_stock_movement
from apps.accounts.models import User
from apps.alerts.services.alerts import notify_back_in_stock
from apps.catalog.models import Product, ProductVariant
from apps.common.exceptions import DomainError
from apps.common.realtime import publish_event
from apps.inventory import messages
from apps.inventory.models import DECREASE_ONLY_KINDS, INCREASE_ONLY_KINDS, MovementKind, StockMovement
from apps.sms.services.send import send_admin_template


def low_stock_level(product: Product) -> int:
    """Stock at or below which the product counts as running low."""
    return product.reorder_level or settings.LOW_STOCK_THRESHOLD


def _lock_unit(product_id: int, variant_id: int | None) -> tuple[Product, ProductVariant | None]:
    """Lock the product (always first) and its variant; a product with variants must be addressed by variant."""
    product = Product.objects.select_for_update().get(pk=product_id)
    if variant_id is None:
        if product.variants.exists():
            raise DomainError(messages.STOCK_VARIANT_REQUIRED)
        return product, None
    variant = ProductVariant.objects.select_for_update(of=("self",)).select_related("color").filter(pk=variant_id, product_id=product_id).first()
    if variant is None:
        raise DomainError(messages.STOCK_VARIANT_INVALID)
    return product, variant


def is_existing_unit(product_id: int | None, variant_id: int | None, variant_label: str) -> bool:
    """Whether a past line still points at something that can hold stock.

    False when its product or variant was deleted, or when the product was split into variants after the line was recorded.
    """
    if product_id is None or not Product.objects.filter(pk=product_id).exists():
        return False
    if variant_id is not None:
        return True
    return not variant_label and not ProductVariant.objects.filter(product_id=product_id).exists()


def _check_direction(kind: str, delta: int) -> None:
    if delta == 0:
        raise DomainError(messages.STOCK_ZERO_CHANGE)
    if kind in INCREASE_ONLY_KINDS and delta < 0:
        raise DomainError(messages.STOCK_MUST_INCREASE)
    if kind in DECREASE_ONLY_KINDS and delta > 0:
        raise DomainError(messages.STOCK_MUST_DECREASE)


def _crossed_low_level(product: Product, before: int, after: int) -> bool:
    return before > low_stock_level(product) >= after or (before > 0 and after == 0)


def _notify_if_running_low(product: Product, before: int, after: int, *, sms: bool = True) -> None:
    if not _crossed_low_level(product, before, after):
        return
    text = f"«{product.title}» ناموجود شد." if after == 0 else f"موجودی «{product.title}» به {after} عدد رسید."
    transaction.on_commit(lambda: publish_event("low_stock", text))
    if sms:
        transaction.on_commit(lambda: _sms_admins_low_stock(product, after))


def sms_admins_after_sale(product_id: int, quantity: int) -> None:
    """Text the admins when a paid order's units took the product to out of stock or its low level."""
    product = Product.objects.get(pk=product_id)
    if _crossed_low_level(product, product.stock + quantity, product.stock):
        transaction.on_commit(lambda: _sms_admins_low_stock(product, product.stock))


def _sms_admins_low_stock(product: Product, after: int) -> None:
    template = "out_of_stock_admin" if after == 0 else "low_stock_admin"
    send_admin_template(template, quiet_key=f"{product.pk}:{after}", product=product.title, stock=after)


def _apply(
    product: Product, variant: ProductVariant | None, delta: int, kind: str, *, actor: User | None, note: str, reference: str, unit_cost: int | None,
) -> StockMovement:
    current = variant.stock if variant else product.stock
    if current + delta < 0:
        raise DomainError(messages.STOCK_INSUFFICIENT)
    if variant:
        ProductVariant.objects.filter(pk=variant.pk).update(stock=F("stock") + delta)
    Product.objects.filter(pk=product.pk).update(stock=F("stock") + delta)
    before_total = product.stock
    movement = StockMovement.objects.create(
        product=product, variant=variant, product_title=product.title, sku=product.sku, option_name=variant.option_name if variant else "", color_name=variant.color_name if variant else "",
        kind=kind, delta=delta, balance_after=current + delta, unit_cost=unit_cost, reference=reference, note=note, actor=actor,
    )
    if is_postable_kind(kind):
        post_stock_movement(movement.pk)
    if kind == MovementKind.RECLASSIFY:
        return movement  # the units only change place inside the product, so nobody is told about a low or refilled stock
    if delta < 0:
        _notify_if_running_low(product, before_total, before_total + delta, sms=kind != MovementKind.ORDER_RESERVE)
    if delta > 0 and before_total == 0:
        transaction.on_commit(lambda: notify_back_in_stock(product.pk))
    return movement


@transaction.atomic
def change_stock(
    *, product_id: int, variant_id: int | None = None, delta: int, kind: str, actor: User | None = None,
    note: str = "", reference: str = "", unit_cost: int | None = None,
) -> StockMovement:
    """Add `delta` units (negative to remove) to one sellable unit and record it in the ledger.

    The only supported way to change Product.stock / ProductVariant.stock; the product total of a
    product with variants stays the sum of its variants.
    """
    _check_direction(kind, delta)
    product, variant = _lock_unit(product_id, variant_id)
    return _apply(product, variant, delta, kind, actor=actor, note=note, reference=reference, unit_cost=unit_cost)


@transaction.atomic
def set_stock(
    *, product_id: int, variant_id: int | None = None, quantity: int, kind: str = MovementKind.MANUAL_EDIT, actor: User | None = None,
    note: str = "", reference: str = "",
) -> StockMovement | None:
    """Move a unit to exactly `quantity`; returns None when it already holds that many."""
    product, variant = _lock_unit(product_id, variant_id)
    delta = quantity - (variant.stock if variant else product.stock)
    if delta == 0:
        return None
    _check_direction(kind, delta)
    return _apply(product, variant, delta, kind, actor=actor, note=note, reference=reference, unit_cost=None)
