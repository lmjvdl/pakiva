from django.apps import apps
from django.db import transaction
from django.utils import timezone

from apps.catalog.models import Product
from apps.common import messages
from apps.common.exceptions import DomainError

# Purchase and sale records; a product that has any of them can never be deleted.
TRADE_LABELS = {
    "orders.orderitem": "سفارش‌ها",
    "inventory.instoresale": "فروش حضوری",
    "inventory.stockreceiptline": "رسید خرید",
    "inventory.stockunit": "سریال‌های خریداری‌شده",
}


def trade_history(product: Product) -> list[str]:
    """Persian names of the purchase and sale sections that have a record of the product."""
    return [label for model, label in TRADE_LABELS.items() if apps.get_model(model)._base_manager.filter(product=product).exists()]


@transaction.atomic
def delete_product(product: Product) -> None:
    """Soft-delete a product that was never bought or sold; the row lock keeps new orders out while checking."""
    locked = Product.objects.select_for_update().get(pk=product.pk)
    history = trade_history(locked)
    if history:
        raise DomainError(messages.PRODUCT_HAS_TRADES.format(places="، ".join(history)))
    locked.deleted_at = timezone.now()
    locked.save(update_fields=["deleted_at", "updated_at"])


def restore_product(product: Product) -> None:
    """Bring a soft-deleted product back exactly as it was, its active state included."""
    product.deleted_at = None
    product.save(update_fields=["deleted_at", "updated_at"])
