from collections import defaultdict
from datetime import date
from typing import Any

from django.db.models import BigIntegerField, Count, ExpressionWrapper, F, QuerySet, Sum
from django.db.models.functions import TruncDate

from apps.orders.models import OrderItem, OrderStatus
from apps.reports.services.periods import DateRange, bucket_label, bucket_start, iter_bucket_starts

REVENUE_STATUSES = (OrderStatus.PAID, OrderStatus.PROCESSING, OrderStatus.SHIPPED, OrderStatus.DELIVERED)

_big = BigIntegerField()
REVENUE = Sum(ExpressionWrapper(F("unit_price") * F("quantity"), output_field=_big))
COST = Sum(ExpressionWrapper(F("cost_price") * F("quantity"), output_field=_big))
DISCOUNT = Sum(ExpressionWrapper((F("original_price") - F("unit_price")) * F("quantity"), output_field=_big))
METRICS = {"revenue": REVENUE, "cost": COST, "units": Sum("quantity"), "orders": Count("order", distinct=True), "discount": DISCOUNT}


def paid_items(date_range: DateRange) -> QuerySet[OrderItem]:
    """Order lines of paid orders whose payment date falls inside the range."""
    return OrderItem.objects.filter(
        order__status__in=REVENUE_STATUSES, order__paid_at__date__gte=date_range.start, order__paid_at__date__lte=date_range.end
    )


def with_profit(row: dict[str, Any]) -> dict[str, Any]:
    """Normalize None sums and add profit/margin (items only; shipping and insurance are pass-through)."""
    clean = {key: int(row.get(key) or 0) for key in METRICS}
    clean["profit"] = clean["revenue"] - clean["cost"]
    clean["margin"] = round(clean["profit"] / clean["revenue"] * 100, 1) if clean["revenue"] else 0.0
    return clean


def totals(date_range: DateRange) -> dict[str, Any]:
    return with_profit(paid_items(date_range).aggregate(**METRICS))


def timeseries(date_range: DateRange, granularity: str) -> list[dict[str, Any]]:
    """Revenue/cost/profit per bucket with zero-filled gaps."""
    daily = paid_items(date_range).annotate(day=TruncDate("order__paid_at")).values("day").annotate(**METRICS)
    buckets: dict[date, dict[str, int]] = defaultdict(lambda: {key: 0 for key in METRICS})
    for row in daily:
        target = buckets[bucket_start(row["day"], granularity)]
        for key in METRICS:
            target[key] += int(row[key] or 0)
    series = []
    for start in iter_bucket_starts(date_range, granularity):
        values = with_profit(buckets.get(start, {}))
        series.append({"start": start.isoformat(), "label": bucket_label(start, granularity), **values})
    return series


def breakdown(date_range: DateRange, *fields: str, limit: int = 50) -> list[dict[str, Any]]:
    """Group paid lines by one or more fields, ordered by revenue."""
    rows = paid_items(date_range).values(*fields).annotate(**METRICS).order_by("-revenue")[:limit]
    return [{**{field: row[field] for field in fields}, **with_profit(row)} for row in rows]


def with_profit_rows(queryset: QuerySet[OrderItem], *fields: str, limit: int = 100) -> list[dict[str, Any]]:
    """Group an arbitrary OrderItem queryset like `breakdown`."""
    rows = queryset.values(*fields).annotate(**METRICS).order_by("-revenue")[:limit]
    return [{**{field: row[field] for field in fields}, **with_profit(row)} for row in rows]
