from django.db.models import BigIntegerField, BooleanField, Case, ExpressionWrapper, F, IntegerField, Q, QuerySet, Value, When
from django.utils import timezone

from apps.catalog.models import Product, ProductVariant


def discount_active_q() -> Q:
    """Q matching products whose discount is currently in effect."""
    now = timezone.now()
    return (
        Q(discount_percent__gt=0)
        & (Q(discount_starts_at__isnull=True) | Q(discount_starts_at__lte=now))
        & (Q(discount_ends_at__isnull=True) | Q(discount_ends_at__gt=now))
    )


def with_pricing(queryset: QuerySet[Product]) -> QuerySet[Product]:
    """Annotate `is_discounted` and `final_price` (integer Toman)."""
    active = discount_active_q()
    discounted_price = ExpressionWrapper(
        F("price") - (F("price") * F("discount_percent")) / 100, output_field=BigIntegerField()
    )
    return queryset.annotate(
        is_discounted=Case(When(active, then=Value(True)), default=Value(False), output_field=BooleanField()),
        final_price=Case(When(active, then=discounted_price), default=F("price"), output_field=BigIntegerField()),
    )


def variant_prices(product: Product, variant: "ProductVariant | None") -> tuple[int, int]:
    """(original, final) unit price in Toman for a product, shifted by the color's price delta.

    `product` must carry the `with_pricing` annotations; the active discount applies on top of the shifted price.
    """
    original = max(0, product.price + (variant.price_delta if variant else 0))
    final = original - original * product.discount_percent // 100 if product.is_discounted else original
    return original, final


def variant_cost(product: Product, variant: "ProductVariant | None") -> int:
    """Purchase price in Toman of one unit of the product in the given color."""
    return max(0, product.cost_price + (variant.cost_delta if variant else 0))


def in_stock_first() -> Case:
    """Leading `order_by` term of every storefront list: available products come before sold-out ones."""
    return Case(When(stock__gt=0, then=Value(0)), default=Value(1), output_field=IntegerField())


def visible_q() -> Q:
    """Q matching products the storefront shows: active, in an active category, and of no brand or an active one."""
    return Q(is_active=True, category__is_active=True) & (Q(brand__isnull=True) | Q(brand__is_active=True))


def public_products() -> QuerySet[Product]:
    """Visible products, ready for storefront listing."""
    queryset = Product.objects.filter(visible_q())
    return with_pricing(queryset.select_related("brand", "category", "special_shipping_provider").prefetch_related("images", "variants__color"))


def amazing_offers(limit: int) -> QuerySet[Product]:
    """Discounted in-stock products, biggest discount first."""
    return public_products().filter(is_discounted=True, stock__gt=0).order_by("-discount_percent", "-created_at")[:limit]


def best_sellers(limit: int) -> QuerySet[Product]:
    """Top products by units sold, available ones first."""
    return public_products().filter(sold_count__gt=0).order_by(in_stock_first(), "-sold_count")[:limit]
