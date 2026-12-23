import secrets
from dataclasses import dataclass, replace

from django.db import transaction

from apps.accounts.models import Address, User
from apps.cart.selectors.cart import build_cart_view, cart_pairs, priced_products
from apps.common import messages
from apps.common.exceptions import DomainError
from apps.common.realtime import publish_event
from apps.catalog.models import FREIGHT_MODES, Product, ProductVariant, ShippingMode
from apps.catalog.selectors.products import variant_cost, variant_prices
from apps.inventory.models import MovementKind
from apps.inventory.services.stock import change_stock
from apps.marketing.models import DiscountCode
from apps.marketing.services import discount as discounts
from apps.orders.models import Order, OrderItem
from apps.payments.models import PaymentGateway
from apps.payments.services.fee import gateway_fee
from apps.orders.services.status import cancel_abandoned_orders, record_status
from apps.shipping.messages import PICKUP_CONFIRM_REQUIRED
from apps.shipping.services.parcel import Parcel
from apps.shipping.services.pickup import pickup_info
from apps.shipping.models import ShippingProvider
from apps.shipping.services.quote import ShippingQuote, coordinated_quotes, quote_options, quote_shipping


@dataclass(frozen=True)
class CheckoutQuote:
    cart: dict
    shipping: ShippingQuote | None
    options: list[ShippingQuote]
    discount_code: str = ""
    discount_amount: int = 0
    gateway_fee: int = 0

    @property
    def pickup(self) -> dict[str, object] | None:
        info = pickup_info() if self.shipping and self.shipping.is_pickup else None
        return info.as_dict() if info else None

    @property
    def total(self) -> int:
        return self.cart["total"] - self.discount_amount + self.gateway_fee + (self.shipping.amount if self.shipping else 0)

    def with_gateway(self, gateway: PaymentGateway) -> "CheckoutQuote":
        """The same quote priced for another payment gateway."""
        return replace(self, gateway_fee=_goods_fee(gateway, self.cart, self.discount_amount))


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


def _parcel(cart: dict) -> Parcel:
    return Parcel(cart["weight_grams"], cart["length_cm"], cart["width_cm"], cart["height_cm"])


def _applied_discount(raw_code: str, user: User, cart: dict) -> tuple[DiscountCode | None, int]:
    """The valid code and its Toman amount for this cart; an empty input means no code."""
    if not raw_code.strip():
        return None, 0
    return discounts.validate_code(raw_code, user, cart["items_total"])


@dataclass(frozen=True)
class _ShippingRule:
    """What the cart's products allow: freight methods, and whether the regular methods are limited to Tipax or dropped."""

    freight: list[ShippingProvider]
    freight_only: bool = False
    tipax_only: bool = False


def _shipping_rule(cart: dict) -> _ShippingRule:
    """The strictest product decides: freight only, then freight or Tipax, then Tipax only, then the default methods."""
    ids = [line["product_id"] for line in cart["items"]]
    products = Product.objects.filter(pk__in=ids).exclude(shipping_mode=ShippingMode.DEFAULT).select_related("special_shipping_provider")
    limited = [p for p in products if p.shipping_mode == ShippingMode.TIPAX or p.special_shipping_provider_id]
    freight = {p.special_shipping_provider_id: p.special_shipping_provider for p in limited if p.shipping_mode in FREIGHT_MODES}
    return _ShippingRule(
        freight=list(freight.values()),
        freight_only=any(p.shipping_mode == ShippingMode.SPECIAL for p in limited),
        tipax_only=bool(limited),
    )


def _shipping_options(rule: _ShippingRule, address: Address, cart: dict, user: User) -> list[ShippingQuote]:
    freight = coordinated_quotes(rule.freight)
    if rule.freight_only:
        return freight
    return [*quote_options(address, cart["items_total"], _parcel(cart), user, tipax_only=rule.tipax_only), *freight]


def _chosen_shipping(rule: _ShippingRule, address: Address, cart: dict, provider_id: int | None, user: User) -> ShippingQuote:
    """The method an order is placed with; a freight-only cart ignores a choice it cannot use."""
    freight = coordinated_quotes(rule.freight)
    chosen = next((option for option in freight if option.provider_id == provider_id), None)
    if chosen or rule.freight_only:
        return chosen or freight[0]
    if freight and provider_id is None:
        return _shipping_options(rule, address, cart, user)[0]
    return quote_shipping(address, cart["items_total"], _parcel(cart), provider_id, user, tipax_only=rule.tipax_only)


def quote_checkout(user: User, address_id: int, provider_id: int | None = None, raw_code: str = "", gateway: PaymentGateway | None = None) -> CheckoutQuote:
    """Cart totals plus every shipping option for the chosen address; the chosen (else default) one is priced in."""
    cancel_abandoned_orders(user)
    address = _user_address(user, address_id)
    cart = _purchasable_cart(user)
    code, amount = _applied_discount(raw_code, user, cart)
    applied = {"discount_code": code.code if code else "", "discount_amount": amount, "gateway_fee": _goods_fee(gateway, cart, amount)}
    options = _shipping_options(_shipping_rule(cart), address, cart, user)
    if not options:
        return CheckoutQuote(cart, None, [], **applied)
    chosen = next((option for option in options if option.provider_id == provider_id), options[0])
    return CheckoutQuote(cart, chosen, options, **applied)


def _goods_fee(gateway: PaymentGateway | None, cart: dict, discount_amount: int) -> int:
    """The gateway commission, charged on the goods price after the discount."""
    return gateway_fee(gateway, cart["items_total"] + cart["insurance_total"] - discount_amount)


def _new_number() -> str:
    while True:
        number = f"PK{secrets.randbelow(10**9):09d}"
        if not Order.objects.filter(number=number).exists():
            return number


@transaction.atomic
def create_order(user: User, address_id: int, provider_id: int | None = None, raw_code: str = "", pickup_confirmed: bool = False, torob_clid: str = "", gateway: PaymentGateway | None = None) -> Order:
    """Snapshot the cart into a pending order, reserve stock and count the discount code use."""
    cancel_abandoned_orders(user)
    address = _user_address(user, address_id)
    cart = _purchasable_cart(user)
    code, discount_amount = _applied_discount(raw_code, user, cart)
    shipping = _chosen_shipping(_shipping_rule(cart), address, cart, provider_id, user)
    fee = _goods_fee(gateway, cart, discount_amount)
    if shipping.is_pickup and not pickup_confirmed:
        raise DomainError(PICKUP_CONFIRM_REQUIRED)
    ids = [line["product_id"] for line in cart["items"]]
    locked = {p.pk: p for p in Product.objects.select_for_update().filter(pk__in=ids)}
    variants = {v.pk: v for v in ProductVariant.objects.select_for_update(of=("self",)).select_related("color").filter(pk__in=[ln["variant_id"] for ln in cart["items"] if ln["variant_id"]])}
    products = priced_products(ids)
    order = Order.objects.create(
        number=_new_number(), user=user, address=address, receiver_name=address.receiver_name, receiver_mobile=address.receiver_mobile,
        province=address.province.name, city=address.city.name, postal_code=address.postal_code, address_line=address.address_line,
        items_total=cart["items_total"], insurance_total=cart["insurance_total"], discount_code=code.code if code else "", discount_amount=discount_amount, shipping_cost=shipping.amount, gateway_fee=fee,
        shipping_provider=shipping.provider, shipping_pay_on_delivery=shipping.pay_on_delivery, shipping_is_pickup=shipping.is_pickup, shipping_needs_coordination=shipping.needs_coordination, shipping_provider_ref_id=shipping.provider_id, destination_city=address.city,
        parcel_weight_grams=cart["weight_grams"], parcel_length_cm=cart["length_cm"], parcel_width_cm=cart["width_cm"],
        parcel_height_cm=cart["height_cm"], torob_clid=torob_clid, total=cart["total"] - discount_amount + fee + shipping.amount,
    )
    if code:
        discounts.redeem(code, user, order.number, discount_amount)
    record_status(order)
    for line in cart["items"]:
        stored, priced = locked[line["product_id"]], products[line["product_id"]]
        quantity = line["quantity"]
        variant = variants.get(line["variant_id"]) if line["variant_id"] else None
        if (variant.stock if variant else stored.stock) < quantity:
            raise DomainError("موجودی یکی از کالاها کافی نیست.")
        change_stock(product_id=stored.pk, variant_id=variant.pk if variant else None, delta=-quantity, kind=MovementKind.ORDER_RESERVE, reference=order.number)
        original_price, unit_price = variant_prices(priced, variant)
        OrderItem.objects.create(
            order=order, product=stored, variant=variant, option_name=variant.option_name if variant else "",
            color_name=variant.color_name if variant else "", color_hex=variant.color_hex if variant else "", title=stored.title, sku=stored.sku, brand_name=stored.brand_name, owner_name=stored.owner.name,
            quantity=quantity, original_price=original_price,
            discount_percent=stored.discount_percent if priced.is_discounted else 0,
            unit_price=unit_price, cost_price=variant_cost(stored, variant), insurance_cost=stored.insurance_cost, is_returnable=stored.is_returnable,
        )
    transaction.on_commit(lambda: publish_event("order_placed", f"سفارش {order.number} ثبت شد و در انتظار پرداخت است."))
    return order
