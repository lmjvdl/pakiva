from django.db import transaction
from django.utils import timezone

from apps.accounting.models import Account
from apps.accounting.posting.sales import post_in_store_sale, post_in_store_sale_undo
from apps.accounts.models import User
from apps.catalog.models import Product, ProductVariant
from apps.catalog.selectors.products import variant_cost, variant_prices, with_pricing
from apps.common.exceptions import DomainError
from apps.inventory import messages
from apps.inventory.models import InStoreSale, MovementKind, StockUnit
from apps.inventory.services.stock import change_stock, is_existing_unit
from apps.inventory.services.units import lock_in_stock_unit, mark_sold, release_sale_unit


def _discount_percent(original: int, actual: int) -> int:
    return round((1 - actual / original) * 100) if original and actual < original else 0


def _serial_unit(product: Product, quantity: int, serial: str) -> StockUnit | None:
    """The unit being sold for a serial-tracked product (one per sale); None for ordinary products."""
    if not product.tracks_serials:
        return None
    if quantity != 1:
        raise DomainError(messages.SERIAL_ONE_PER_SALE)
    if not serial.strip():
        raise DomainError(messages.SERIAL_REQUIRED)
    return lock_in_stock_unit(product, serial)


@transaction.atomic
def record_in_store_sale(
    *, product_id: int, variant_id: int | None, quantity: int, unit_price: int | None = None, actor: User | None = None,
    payment_account: Account | None = None, serial: str = "", post: bool = True,
) -> InStoreSale:
    """Sell `quantity` units over the counter: remove them from stock and freeze price and cost for the reports.

    Without `unit_price` the product's current storefront price (with any active discount) is used.
    """
    product = with_pricing(Product.objects.select_related("brand", "owner")).get(pk=product_id)
    cost = variant_cost(product, ProductVariant.objects.filter(pk=variant_id, product_id=product_id).first() if variant_id else None)
    unit = _serial_unit(product, quantity, serial)
    if unit is not None:
        cost = unit.cost
    movement = change_stock(
        product_id=product_id, variant_id=variant_id, delta=-quantity, kind=MovementKind.IN_STORE_SALE, actor=actor, unit_cost=cost,
    )
    original_price, listed_price = variant_prices(product, movement.variant)
    price = listed_price if unit_price is None else unit_price
    sale = InStoreSale.objects.create(
        product=product, variant=movement.variant, title=product.title, sku=product.sku, option_name=movement.option_name, color_name=movement.color_name, brand_name=product.brand.name,
        owner_name=product.owner.name, quantity=quantity, original_price=original_price, discount_percent=_discount_percent(original_price, price),
        unit_price=price, cost_price=cost, actor=actor, movement=movement, payment_account=payment_account,
    )
    if unit is not None:
        mark_sold(unit, price=price, sale=sale, actor=actor)
    if post:
        post_in_store_sale(sale.pk)
    return sale


@transaction.atomic
def undo_in_store_sale(sale: InStoreSale, actor: User | None) -> InStoreSale:
    """Void a mistaken sale: the units return to stock and the sale leaves the reports."""
    sale = InStoreSale.objects.select_for_update().get(pk=sale.pk)
    if hasattr(sale, "contract_item"):
        raise DomainError(messages.SALE_IN_CONTRACT)
    if sale.voided_at is not None:
        raise DomainError(messages.IN_STORE_SALE_ALREADY_UNDONE)
    if not is_existing_unit(sale.product_id, sale.variant_id, sale.variant_label):
        raise DomainError(messages.IN_STORE_SALE_CANNOT_RESTORE)
    sale.undo_movement = change_stock(
        product_id=sale.product_id, variant_id=sale.variant_id, delta=sale.quantity, kind=MovementKind.IN_STORE_SALE_UNDO, actor=actor,
        note=f"برگشت فروش حضوری {sale.pk}",
    )
    sale.voided_at = timezone.now()
    sale.save(update_fields=["undo_movement", "voided_at"])
    release_sale_unit(sale.pk)
    post_in_store_sale_undo(sale.pk)
    return sale
