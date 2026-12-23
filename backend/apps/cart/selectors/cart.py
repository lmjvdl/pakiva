from typing import Any

from apps.accounts.models import User
from apps.catalog.models import Product
from apps.catalog.selectors.products import public_products, variant_prices
from apps.catalog.serializers.product_public import ProductListSerializer
from apps.cart.models import Cart
from apps.orders.models import OrderItem, OrderStatus


def get_cart(user: User) -> Cart:
    """Return (creating if needed) the user's cart."""
    return Cart.objects.get_or_create(user=user)[0]


CartLine = tuple[int, int | None, int]
"""(product_id, variant_id, quantity); variant_id is None for products sold without variants."""


def cart_pairs(user: User) -> list[CartLine]:
    """Lines of a user's cart."""
    return list(get_cart(user).items.values_list("product_id", "variant_id", "quantity"))


def held_units(user: User) -> dict[tuple[int, int | None], int]:
    """Units the user's own unpaid orders hold in stock, by (product_id, variant_id); they still count as available to that user."""
    rows = OrderItem.objects.filter(order__user=user, order__status=OrderStatus.PENDING_PAYMENT, product__isnull=False).values_list("product_id", "variant_id", "quantity")
    held: dict[tuple[int, int | None], int] = {}
    for product_id, variant_id, quantity in rows:
        held[(product_id, variant_id)] = held.get((product_id, variant_id), 0) + quantity
    return held


def priced_products(product_ids: list[int]) -> dict[int, Product]:
    """Currently purchasable products with pricing annotations, by id."""
    return {p.pk: p for p in public_products().filter(pk__in=product_ids)}


def resolve_variant(product: Product, variant_id: int | None):
    """The variant a line refers to, or None when the line is valid without one.

    Raises LookupError when the product needs a variant that was not chosen or does not belong to it.
    """
    variants = {v.pk: v for v in product.variants.all()}
    if not variants:
        if variant_id is not None:
            raise LookupError
        return None
    if variant_id not in variants:
        raise LookupError
    return variants[variant_id]


def build_cart_view(pairs: list[CartLine], context: dict[str, Any] | None = None, held: dict[tuple[int, int | None], int] | None = None) -> dict[str, Any]:
    """Compute lines and totals for cart lines. Used for users and guests; `held` adds back units reserved by the user's own unpaid orders."""
    held = held or {}
    products = priced_products([pid for pid, _, _ in pairs])
    lines: list[dict[str, Any]] = []
    items_total = insurance_total = weight = height = length = width = 0
    for product_id, variant_id, quantity in pairs:
        product = products.get(product_id)
        try:
            variant = resolve_variant(product, variant_id) if product else None
        except LookupError:
            product = None
        if product is None:
            lines.append({"product_id": product_id, "variant_id": variant_id, "variant": None, "available": False})
            continue
        stock = (variant.stock if variant else product.stock) + held.get((product_id, variant.pk if variant else None), 0)
        quantity = min(quantity, stock) if stock else quantity
        original_price, unit_price = variant_prices(product, variant)
        line_total = unit_price * quantity
        line_insurance = product.insurance_cost * quantity
        available = stock >= quantity > 0
        lines.append({
            "product_id": product_id,
            "variant_id": variant.pk if variant else None,
            "variant": {"id": variant.pk, "option_name": variant.option_name, "name": variant.color_name, "hex_code": variant.color_hex} if variant else None,
            "product": ProductListSerializer(product, context=context or {}).data,
            "quantity": quantity,
            "unit_price": unit_price,
            "unit_original_price": original_price,
            "insurance_cost": product.insurance_cost,
            "line_total": line_total,
            "line_insurance": line_insurance,
            "max_quantity": stock,
            "available": available,
        })
        if available:
            items_total += line_total
            insurance_total += line_insurance
            weight += product.weight_grams * quantity
            length, width = max(length, product.length_cm), max(width, product.width_cm)
            height += product.height_cm * quantity
    return {
        "items": lines,
        "items_count": sum(line["quantity"] for line in lines if line.get("available")),
        "items_total": items_total,
        "insurance_total": insurance_total,
        "total": items_total + insurance_total,
        "weight_grams": weight,
        "length_cm": length,
        "width_cm": width,
        "height_cm": height,
    }
