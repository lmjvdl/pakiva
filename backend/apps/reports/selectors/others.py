from collections import Counter, defaultdict
from datetime import datetime, time, timedelta
from typing import Any

from django.conf import settings
from django.db.models import Avg, BigIntegerField, Count, ExpressionWrapper, F, Max, Min, Q, Sum
from django.utils import timezone

from apps.accounts.models import User
from apps.catalog.models import Product
from apps.inventory.selectors.stock import with_low_level
from apps.orders.models import Order, OrderStatus
from apps.payments.models import Payment
from apps.reports.selectors.sales import REVENUE_STATUSES, paid_items
from apps.reports.services.periods import DateRange
from apps.comments.models import ArticleComment
from apps.common.models import ModerationStatus
from apps.feedback.models import Feedback, FeedbackStatus
from apps.qa.models import Question
from apps.reviews.models import Review
from apps.tickets.models import Ticket, TicketStatus


def _bounds(date_range: DateRange) -> tuple[datetime, datetime]:
    zone = timezone.get_current_timezone()
    return (
        timezone.make_aware(datetime.combine(date_range.start, time.min), zone),
        timezone.make_aware(datetime.combine(date_range.end, time.max), zone),
    )


def customers_report(date_range: DateRange, limit: int = 50) -> dict[str, Any]:
    items = paid_items(date_range)
    buyer_ids = set(items.values_list("order__user_id", flat=True))
    start, _ = _bounds(date_range)
    returning = set(
        Order.objects.filter(user_id__in=buyer_ids, status__in=REVENUE_STATUSES, paid_at__lt=start).values_list("user_id", flat=True)
    )
    top = (
        Order.objects.filter(status__in=REVENUE_STATUSES, paid_at__date__gte=date_range.start, paid_at__date__lte=date_range.end)
        .values("user_id", "user__mobile", "user__first_name", "user__last_name")
        .annotate(orders=Count("id"), spent=Sum("items_total"))
        .order_by("-spent")[:limit]
    )
    return {
        "summary": {
            "buyers": len(buyer_ids),
            "returning": len(returning),
            "new_buyers": len(buyer_ids) - len(returning),
            "signups": User.objects.filter(date_joined__date__gte=date_range.start, date_joined__date__lte=date_range.end).count(),
        },
        "rows": [
            {"mobile": r["user__mobile"] or "", "name": f'{r["user__first_name"]} {r["user__last_name"]}'.strip(), "orders": r["orders"], "spent": int(r["spent"] or 0)}
            for r in top
        ],
    }


def inventory_report(limit: int = 100) -> dict[str, Any]:
    threshold = settings.LOW_STOCK_THRESHOLD
    products = with_low_level(Product.objects.filter(is_active=True))
    value = ExpressionWrapper(F("stock") * F("cost_price"), output_field=BigIntegerField())
    retail = ExpressionWrapper(F("stock") * F("price"), output_field=BigIntegerField())
    totals = products.aggregate(units=Sum("stock"), cost_value=Sum(value), retail_value=Sum(retail))
    low = products.filter(stock__lte=F("low_level")).order_by("stock").values("id", "title", "sku", "stock")[:limit]
    return {
        "summary": {
            "threshold": threshold,
            "units": int(totals["units"] or 0),
            "cost_value": int(totals["cost_value"] or 0),
            "retail_value": int(totals["retail_value"] or 0),
            "out_of_stock": products.filter(stock=0).count(),
            "low_stock": products.filter(stock__gt=0, stock__lte=F("low_level")).count(),
        },
        "rows": list(low),
    }


def payments_report(date_range: DateRange) -> list[dict[str, Any]]:
    rows = (
        Payment.objects.filter(created_at__date__gte=date_range.start, created_at__date__lte=date_range.end)
        .values("gateway__title", "status")
        .annotate(count=Count("id"), amount=Sum("amount"))
        .order_by("gateway__title", "status")
    )
    return [{"gateway": r["gateway__title"], "status": r["status"], "count": r["count"], "amount": int(r["amount"] or 0)} for r in rows]


def orders_report(date_range: DateRange) -> dict[str, Any]:
    orders = Order.objects.filter(created_at__date__gte=date_range.start, created_at__date__lte=date_range.end)
    labels = dict(OrderStatus.choices)
    by_status = [{"status": r["status"], "label": labels[r["status"]], "count": r["count"], "total": int(r["total"] or 0)} for r in orders.values("status").annotate(count=Count("id"), total=Sum("total"))]
    by_province = (
        orders.filter(status__in=REVENUE_STATUSES).values("province").annotate(orders=Count("id"), total=Sum("total")).order_by("-total")[:20]
    )
    return {
        "by_status": by_status,
        "by_province": [{"province": r["province"], "orders": r["orders"], "total": int(r["total"] or 0)} for r in by_province],
    }


def tickets_report(date_range: DateRange) -> dict[str, Any]:
    tickets = Ticket.objects.filter(created_at__date__gte=date_range.start, created_at__date__lte=date_range.end).select_related("department")
    labels = dict(TicketStatus.choices)
    by_status = [{"status": r["status"], "label": labels[r["status"]], "count": r["count"]} for r in tickets.values("status").annotate(count=Count("id"))]
    by_department: dict[str, int] = Counter(t.department.name for t in tickets)
    response_hours: list[float] = []
    breached = 0
    now = timezone.now()
    for ticket in tickets:
        due = ticket.created_at + timedelta(hours=ticket.department.response_sla_hours)
        if ticket.first_response_at:
            response_hours.append((ticket.first_response_at - ticket.created_at).total_seconds() / 3600)
            breached += ticket.first_response_at > due
        elif now > due:
            breached += 1
    rating = tickets.aggregate(avg=Avg("rating"))["avg"]
    return {
        "summary": {
            "total": tickets.count(),
            "avg_first_response_hours": round(sum(response_hours) / len(response_hours), 1) if response_hours else None,
            "sla_breached": breached,
            "avg_rating": round(float(rating), 2) if rating is not None else None,
        },
        "by_status": by_status,
        "by_department": [{"department": name, "count": count} for name, count in by_department.items()],
    }


def live_counters() -> dict[str, int]:
    """Not period-bound: what needs attention right now."""
    from apps.tickets.selectors.tickets import with_overdue

    return {
        "orders_to_process": Order.objects.filter(status=OrderStatus.PAID).count(),
        "open_tickets": Ticket.objects.exclude(status=TicketStatus.CLOSED).count(),
        "overdue_tickets": with_overdue(Ticket.objects.all()).filter(is_overdue=True).count(),
        "low_stock": with_low_level(Product.objects.filter(is_active=True)).filter(stock__lte=F("low_level")).count(),
        "pending_reviews": Review.objects.filter(status=ModerationStatus.PENDING).count(),
        "pending_questions": Question.objects.filter(status=ModerationStatus.PENDING).count(),
        "pending_comments": ArticleComment.objects.filter(status=ModerationStatus.PENDING).count(),
        "new_feedback": Feedback.objects.filter(status=FeedbackStatus.NEW).count(),
    }


def community_overview() -> dict[str, Any]:
    """Dashboard widget: review/recommendation stats and the shoppers' own negative points (cons).

    Cons are free text the shopper chose to highlight as a drawback; unlike the star rating, nothing else
    on the site aggregates or surfaces them, so without this widget staff would have to open every review.
    """
    approved = Review.objects.filter(status=ModerationStatus.APPROVED)
    rating = approved.aggregate(avg=Avg("rating"))["avg"]
    negative_reviews = (
        Review.objects.exclude(cons=[])
        .select_related("product", "user")
        .order_by("-created_at")[:8]
    )
    return {
        "reviews_total": approved.count(),
        "avg_rating": round(float(rating), 2) if rating is not None else None,
        "low_rated": approved.filter(rating__lte=2).count(),
        "recent_negative_points": [
            {
                "review_id": review.pk,
                "product": review.product.title,
                "product_slug": review.product.slug,
                "rating": review.rating,
                "cons": review.cons,
                "created_at": review.created_at.isoformat(),
            }
            for review in negative_reviews
        ],
    }
