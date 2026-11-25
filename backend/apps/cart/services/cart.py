from django.db import transaction

from apps.accounts.models import User
from apps.cart.models import CartItem
from apps.cart.selectors.cart import get_cart, priced_products
from apps.common import messages
from apps.common.exceptions import DomainError

OUT_OF_STOCK = "موجودی این کالا کافی نیست."
MAX_LINE_QUANTITY = 100


def _validated_product(product_id: int, quantity: int):
    product = priced_products([product_id]).get(product_id)
    if product is None:
        raise DomainError(messages.CART_PRODUCT_NOT_FOUND, 404)
    if quantity > product.stock or quantity > MAX_LINE_QUANTITY:
        raise DomainError(OUT_OF_STOCK)
    return product


def set_quantity(user: User, product_id: int, quantity: int) -> None:
    """Set a line's quantity (0 removes it)."""
    cart = get_cart(user)
    if quantity <= 0:
        cart.items.filter(product_id=product_id).delete()
        return
    _validated_product(product_id, quantity)
    CartItem.objects.update_or_create(cart=cart, product_id=product_id, defaults={"quantity": quantity})


def add_item(user: User, product_id: int, quantity: int) -> None:
    """Increase a line's quantity, respecting stock."""
    existing = get_cart(user).items.filter(product_id=product_id).first()
    set_quantity(user, product_id, (existing.quantity if existing else 0) + quantity)


def clear(user: User) -> None:
    get_cart(user).items.all().delete()


@transaction.atomic
def merge_guest_items(user: User, pairs: list[tuple[int, int]]) -> None:
    """Merge a guest cart into the user's cart; clamps to stock instead of failing."""
    products = priced_products([pid for pid, _ in pairs])
    cart = get_cart(user)
    for product_id, quantity in pairs:
        product = products.get(product_id)
        if product is None or product.stock == 0:
            continue
        existing = cart.items.filter(product_id=product_id).first()
        total = min((existing.quantity if existing else 0) + quantity, product.stock, MAX_LINE_QUANTITY)
        CartItem.objects.update_or_create(cart=cart, product_id=product_id, defaults={"quantity": total})
