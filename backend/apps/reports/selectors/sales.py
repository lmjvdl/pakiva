from collections import defaultdict
from datetime import date
from typing import Any

from django.db.models import BigIntegerField, Count, ExpressionWrapper, F, Model, QuerySet, Sum
from django.db.models.functions import TruncDate

from apps.inventory.models import InStoreSale
from apps.orders.models import OrderItem, OrderStatus
from apps.reports.services.periods import DateRange, bucket_label, bucket_start, iter_bucket_starts

REVENUE_STATUSES = (OrderStatus.PAID, OrderStatus.PROCESSING, OrderStatus.PACKING, OrderStatus.SHIPPED, OrderStatus.DELIVERED)

_big = BigIntegerField()
REVENUE = Sum(ExpressionWrapper(F("unit_price") * F("quantity"), output_field=_big))
COST = Sum(ExpressionWrapper(F("cost_price") * F("quantity"), output_field=_big))
DISCOUNT = Sum(ExpressionWrapper((F("original_price") - F("unit_price")) * F("quantity"), output_field=_big))
STORE_METRICS = {"revenue": REVENUE, "cost": COST, "units": Sum("quantity"), "orders": Count("pk"), "discount": DISCOUNT}

# Web order lines are counted net of returns: refunded units leave revenue, units that did not go back to stock
# (damaged or lost) stay in the cost, so profit shows the real loss.
_kept = F("quantity") - F("returned_quantity")
ORDER_METRICS = {
    "revenue": Sum(ExpressionWrapper(F("unit_price") * _kept, output_field=_big)),
    "cost": Sum(ExpressionWrapper(F("cost_price") * (F("quantity") - F("restocked_quantity")), output_field=_big)),
    "units": Sum(ExpressionWrapper(_kept, output_field=_big)),
    "orders": Count("order", distinct=True),
    "discount": Sum(ExpressionWrapper((F("original_price") - F("unit_price")) * _kept, output_field=_big)),
}
METRICS = ORDER_METRICS


def paid_items(date_range: DateRange) -> QuerySet[OrderItem]:
    """Order lines of paid orders whose payment date falls inside the range."""
    return OrderItem.objects.filter(
        order__status__in=REVENUE_STATUSES, order__paid_at__date__gte=date_range.start, order__paid_at__date__lte=date_range.end
    )


def store_sales(date_range: DateRange) -> QuerySet[InStoreSale]:
    """Over-the-counter sales sold inside the range (voided ones never count)."""
    return InStoreSale.objects.filter(voided_at__isnull=True, sold_at__date__gte=date_range.start, sold_at__date__lte=date_range.end)


def pickup_items(date_range: DateRange) -> QuerySet[OrderItem]:
    """Paid lines of orders the customer collects at the store: they count as in-person sales."""
    return paid_items(date_range).filter(order__shipping_is_pickup=True)


def sources(date_range: DateRange) -> list[QuerySet[Any]]:
    """Every place revenue comes from: web order lines and in-store sales share the same snapshot fields."""
    return [paid_items(date_range), store_sales(date_range)]


def _metrics(model: type[Model]) -> dict[str, Any]:
    return ORDER_METRICS if model is OrderItem else STORE_METRICS


def _day_field(model: type[Model]) -> str:
    return "order__paid_at" if model is OrderItem else "sold_at"


def _add(target: dict[str, int], row: dict[str, Any]) -> None:
    for key in METRICS:
        target[key] += int(row.get(key) or 0)


def with_profit(row: dict[str, Any]) -> dict[str, Any]:
    """Normalize None sums and add profit/margin (items only; shipping and insurance are pass-through)."""
    clean = {key: int(row.get(key) or 0) for key in METRICS}
    clean["profit"] = clean["revenue"] - clean["cost"]
    clean["margin"] = round(clean["profit"] / clean["revenue"] * 100, 1) if clean["revenue"] else 0.0
    return clean


def aggregate(querysets: list[QuerySet[Any]]) -> dict[str, Any]:
    """Totals over several line sources (orders and in-store sales) as one profit row."""
    total = {key: 0 for key in METRICS}
    for queryset in querysets:
        _add(total, queryset.aggregate(**_metrics(queryset.model)))
    return with_profit(total)


def totals(date_range: DateRange) -> dict[str, Any]:
    result = aggregate(sources(date_range))
    store = aggregate([store_sales(date_range), pickup_items(date_range)])
    return {**result, "store_revenue": store["revenue"], "store_profit": store["profit"]}


def timeseries(date_range: DateRange, granularity: str) -> list[dict[str, Any]]:
    """Revenue/cost/profit per bucket with zero-filled gaps."""
    buckets: dict[date, dict[str, int]] = defaultdict(lambda: {key: 0 for key in METRICS})
    for queryset in sources(date_range):
        day = _day_field(queryset.model)
        for row in queryset.annotate(day=TruncDate(day)).values("day").annotate(**_metrics(queryset.model)):
            _add(buckets[bucket_start(row["day"], granularity)], row)
    series = []
    for start in iter_bucket_starts(date_range, granularity):
        values = with_profit(buckets.get(start, {}))
        series.append({"start": start.isoformat(), "label": bucket_label(start, granularity), **values})
    return series


def with_profit_rows(querysets: list[QuerySet[Any]], *fields: str, limit: int = 100) -> list[dict[str, Any]]:
    """Group the lines of every source by the given fields (equal keys are merged), biggest revenue first."""
    merged: dict[tuple[Any, ...], dict[str, int]] = {}
    for queryset in querysets:
        for row in queryset.values(*fields).annotate(**_metrics(queryset.model)).order_by():
            _add(merged.setdefault(tuple(row[field] for field in fields), {key: 0 for key in METRICS}), row)
    rows = [{**dict(zip(fields, key, strict=True)), **with_profit(values)} for key, values in merged.items()]
    return sorted(rows, key=lambda row: row["revenue"], reverse=True)[:limit]


def breakdown(date_range: DateRange, *fields: str, limit: int = 50) -> list[dict[str, Any]]:
    """Group paid lines and in-store sales by one or more fields, ordered by revenue."""
    return with_profit_rows(sources(date_range), *fields, limit=limit)
