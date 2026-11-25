from typing import Any

from apps.accounts.models import User
from apps.catalog.models import Product
from apps.catalog.selectors.products import public_products
from apps.catalog.serializers.product_public import ProductListSerializer
from apps.cart.models import Cart


def get_cart(user: User) -> Cart:
    """Return (creating if needed) the user's cart."""
    return Cart.objects.get_or_create(user=user)[0]


def cart_pairs(user: User) -> list[tuple[int, int]]:
    """(product_id, quantity) pairs of a user's cart."""
    return list(get_cart(user).items.values_list("product_id", "quantity"))


def priced_products(product_ids: list[int]) -> dict[int, Product]:
    """Currently purchasable products with pricing annotations, by id."""
    return {p.pk: p for p in public_products().filter(pk__in=product_ids)}


def build_cart_view(pairs: list[tuple[int, int]], context: dict[str, Any] | None = None) -> dict[str, Any]:
    """Compute lines and totals for (product_id, quantity) pairs. Used for users and guests."""
    products = priced_products([pid for pid, _ in pairs])
    lines: list[dict[str, Any]] = []
    items_total = insurance_total = weight = 0
    for product_id, quantity in pairs:
        product = products.get(product_id)
        if product is None:
            lines.append({"product_id": product_id, "available": False})
            continue
        quantity = min(quantity, product.stock) if product.stock else quantity
        line_total = product.final_price * quantity
        line_insurance = product.insurance_cost * quantity
        available = product.stock >= quantity > 0
        lines.append({
            "product_id": product_id,
            "product": ProductListSerializer(product, context=context or {}).data,
            "quantity": quantity,
            "unit_price": product.final_price,
            "insurance_cost": product.insurance_cost,
            "line_total": line_total,
            "line_insurance": line_insurance,
            "max_quantity": product.stock,
            "available": available,
        })
        if available:
            items_total += line_total
            insurance_total += line_insurance
            weight += product.weight_grams * quantity
    return {
        "items": lines,
        "items_count": sum(line["quantity"] for line in lines if line.get("available")),
        "items_total": items_total,
        "insurance_total": insurance_total,
        "total": items_total + insurance_total,
        "weight_grams": weight,
    }
