import secrets
from dataclasses import dataclass

from django.db import transaction

from apps.accounts.models import Address, User
from apps.cart.selectors.cart import build_cart_view, cart_pairs, priced_products
from apps.common import messages
from apps.common.exceptions import DomainError
from apps.catalog.models import Product
from apps.orders.models import Order, OrderItem
from apps.shipping.services.quote import ShippingQuote, quote_shipping


@dataclass(frozen=True)
class CheckoutQuote:
    cart: dict
    shipping: ShippingQuote

    @property
    def total(self) -> int:
        return self.cart["total"] + self.shipping.amount


def _user_address(user: User, address_id: int) -> Address:
    address = Address.objects.filter(user=user, pk=address_id).select_related("province", "city").first()
    if address is None:
        raise DomainError(messages.ADDRESS_REQUIRED)
    return address


def _purchasable_cart(user: User) -> dict:
    cart = build_cart_view(cart_pairs(user))
    if not cart["items_count"] or any(not line["available"] for line in cart["items"]):
        raise DomainError(messages.CART_EMPTY if not cart["items_count"] else "برخی کالاهای سبد خرید موجود نیستند. لطفاً سبد را بررسی کنید.")
    return cart


def quote_checkout(user: User, address_id: int) -> CheckoutQuote:
    """Cart totals plus shipping cost for the chosen address."""
    address = _user_address(user, address_id)
    cart = _purchasable_cart(user)
    return CheckoutQuote(cart, quote_shipping(address, cart["items_total"], cart["weight_grams"]))


def _new_number() -> str:
    while True:
        number = f"PK{secrets.randbelow(10**9):09d}"
        if not Order.objects.filter(number=number).exists():
            return number


@transaction.atomic
def create_order(user: User, address_id: int) -> Order:
    """Snapshot the cart into a pending order and reserve stock."""
    address = _user_address(user, address_id)
    cart = _purchasable_cart(user)
    shipping = quote_shipping(address, cart["items_total"], cart["weight_grams"])
    ids = [line["product_id"] for line in cart["items"]]
    locked = {p.pk: p for p in Product.objects.select_for_update().filter(pk__in=ids)}
    products = priced_products(ids)
    order = Order.objects.create(
        number=_new_number(), user=user, receiver_name=address.receiver_name, receiver_mobile=address.receiver_mobile,
        province=address.province.name, city=address.city.name, postal_code=address.postal_code, address_line=address.address_line,
        items_total=cart["items_total"], insurance_total=cart["insurance_total"], shipping_cost=shipping.amount,
        shipping_provider=shipping.provider, total=cart["total"] + shipping.amount,
    )
    for line in cart["items"]:
        stored, priced = locked[line["product_id"]], products[line["product_id"]]
        quantity = line["quantity"]
        if stored.stock < quantity:
            raise DomainError("موجودی یکی از کالاها کافی نیست.")
        stored.stock -= quantity
        stored.save(update_fields=["stock"])
        OrderItem.objects.create(
            order=order, product=stored, title=stored.title, sku=stored.sku, brand_name=stored.brand.name, owner_name=stored.owner.name,
            quantity=quantity, original_price=stored.price,
            discount_percent=stored.discount_percent if priced.is_discounted else 0,
            unit_price=priced.final_price, cost_price=stored.cost_price, insurance_cost=stored.insurance_cost,
        )
    return order
