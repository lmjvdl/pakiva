from typing import Any

from django.conf import settings
from django.db.models import BigIntegerField, Case, Count, ExpressionWrapper, F, IntegerField, QuerySet, Sum, Value, When

from apps.catalog.models import Product, ProductVariant
from apps.catalog.selectors.products import with_pricing
from apps.inventory.models import ReceiptStatus, StockReceipt, Stocktake, StocktakeStatus


def with_low_level(queryset: QuerySet[Product]) -> QuerySet[Product]:
    """Annotate each product with the stock level at or below which it counts as 'low'."""
    return queryset.annotate(
        low_level=Case(
            When(reorder_level__gt=0, then=F("reorder_level")),
            default=Value(settings.LOW_STOCK_THRESHOLD),
            output_field=IntegerField(),
        )
    )


def stock_queryset() -> QuerySet[Product]:
    """Products with their colors and low-stock level, ready for the warehouse list."""
    return with_low_level(with_pricing(Product.objects.select_related("category", "brand").prefetch_related("variants__color", "images")))


def stock_overview() -> dict[str, Any]:
    """Headline numbers of the warehouse (money values are admin-only by nature of this endpoint)."""
    products = stock_queryset().filter(is_active=True)
    cost = ExpressionWrapper(F("stock") * F("cost_price"), output_field=BigIntegerField())
    retail = ExpressionWrapper(F("stock") * F("price"), output_field=BigIntegerField())
    totals = products.aggregate(units=Sum("stock"), cost_value=Sum(cost), retail_value=Sum(retail), products=Count("pk"))
    shifts = ProductVariant.objects.filter(product__in=products).aggregate(
        cost=Sum(ExpressionWrapper(F("stock") * F("cost_delta"), output_field=BigIntegerField())),
        retail=Sum(ExpressionWrapper(F("stock") * F("price_delta"), output_field=BigIntegerField())),
    )
    return {
        "products": totals["products"],
        "units": totals["units"] or 0,
        "cost_value": (totals["cost_value"] or 0) + (shifts["cost"] or 0),
        "retail_value": (totals["retail_value"] or 0) + (shifts["retail"] or 0),
        "out_of_stock": products.filter(stock=0).count(),
        "low_stock": products.filter(stock__gt=0, stock__lte=F("low_level")).count(),
        "open_stocktakes": Stocktake.objects.filter(status=StocktakeStatus.OPEN).count(),
        "draft_receipts": StockReceipt.objects.filter(status=ReceiptStatus.DRAFT).count(),
    }
