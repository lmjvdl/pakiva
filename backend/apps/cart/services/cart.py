from django.db import transaction

from apps.accounts.models import User
from apps.cart.models import CartItem
from apps.cart.selectors.cart import CartLine, get_cart, priced_products, resolve_variant
from apps.common import messages
from apps.common.exceptions import DomainError

OUT_OF_STOCK = "موجودی این کالا کافی نیست."
MAX_LINE_QUANTITY = 100


def _validated_stock(product_id: int, variant_id: int | None) -> int:
    """Units available for the line; raises a domain error when the line itself is invalid."""
    product = priced_products([product_id]).get(product_id)
    if product is None:
        raise DomainError(messages.CART_PRODUCT_NOT_FOUND, 404)
    if variant_id is None and product.variants.all():
        raise DomainError(messages.CART_COLOR_REQUIRED)
    try:
        variant = resolve_variant(product, variant_id)
    except LookupError:
        raise DomainError(messages.CART_COLOR_INVALID, 404)
    return variant.stock if variant else product.stock


def _validated_line(product_id: int, variant_id: int | None, quantity: int) -> None:
    stock = _validated_stock(product_id, variant_id)
    if quantity > stock or quantity > MAX_LINE_QUANTITY:
        raise DomainError(messages.CART_COLOR_OUT_OF_STOCK if variant_id else OUT_OF_STOCK)


def set_quantity(user: User, product_id: int, variant_id: int | None, quantity: int) -> None:
    """Set a line's quantity (0 removes it)."""
    cart = get_cart(user)
    if quantity <= 0:
        cart.items.filter(product_id=product_id, variant_id=variant_id).delete()
        return
    _validated_line(product_id, variant_id, quantity)
    CartItem.objects.update_or_create(cart=cart, product_id=product_id, variant_id=variant_id, defaults={"quantity": quantity})


def add_item(user: User, product_id: int, variant_id: int | None, quantity: int) -> None:
    """Increase a line's quantity, respecting stock."""
    existing = get_cart(user).items.filter(product_id=product_id, variant_id=variant_id).first()
    set_quantity(user, product_id, variant_id, (existing.quantity if existing else 0) + quantity)


def clear(user: User) -> None:
    get_cart(user).items.all().delete()


@transaction.atomic
def merge_guest_items(user: User, lines: list[CartLine]) -> None:
    """Merge a guest cart into the user's cart; clamps to stock and skips invalid lines instead of failing."""
    cart = get_cart(user)
    for product_id, variant_id, quantity in lines:
        try:
            stock = _validated_stock(product_id, variant_id)
        except DomainError:
            continue
        if stock == 0:
            continue
        existing = cart.items.filter(product_id=product_id, variant_id=variant_id).first()
        total = min((existing.quantity if existing else 0) + quantity, stock, MAX_LINE_QUANTITY)
        CartItem.objects.update_or_create(cart=cart, product_id=product_id, variant_id=variant_id, defaults={"quantity": total})
