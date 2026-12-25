from collections import Counter, defaultdict
from collections.abc import Callable
from datetime import datetime, time, timedelta
from typing import Any

from django.conf import settings
from django.db.models import Avg, BigIntegerField, Count, ExpressionWrapper, F, Max, Min, Q, QuerySet, Sum
from django.utils import timezone

from apps.buyerphotos.codenames import BUYER_PHOTO_MODERATE
from apps.comments.codenames import COMMENT_MODERATE
from apps.feedback.codenames import FEEDBACK_MANAGE
from apps.inventory.codenames import INVENTORY_VIEW
from apps.orders.codenames import ORDER_VIEW
from apps.qa.codenames import QA_MODERATE
from apps.returns.codenames import RETURN_VIEW
from apps.reviews.codenames import REVIEW_MODERATE
from apps.tickets.codenames import TICKET_VIEW
from apps.accounts.models import User
from apps.catalog.models import Product, ProductVariant
from apps.inventory.selectors.stock import with_low_level
from apps.orders.models import CancellationRefundStatus, Order, OrderCancellation, OrderStatus
from apps.payments.models import Payment, PaymentStatus
from apps.reports.selectors.sales import REVENUE_STATUSES, paid_items
from apps.reports.services.periods import DateRange
from apps.buyerphotos.models import PhotoSubmission
from apps.comments.models import ArticleComment
from apps.common.models import ModerationStatus
from apps.feedback.models import Feedback, FeedbackStatus
from apps.qa.models import Question
from apps.returns.models import ReturnItem, ReturnRequest, ReturnStatus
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
    shifts = ProductVariant.objects.filter(product__in=products).aggregate(
        cost=Sum(ExpressionWrapper(F("stock") * F("cost_delta"), output_field=BigIntegerField())),
        retail=Sum(ExpressionWrapper(F("stock") * F("price_delta"), output_field=BigIntegerField())),
    )
    low = products.filter(stock__lte=F("low_level")).order_by("stock").prefetch_related("variants__color")[:limit]
    return {
        "summary": {
            "threshold": threshold,
            "units": int(totals["units"] or 0),
            "cost_value": int((totals["cost_value"] or 0) + (shifts["cost"] or 0)),
            "retail_value": int((totals["retail_value"] or 0) + (shifts["retail"] or 0)),
            "out_of_stock": products.filter(stock=0).count(),
            "low_stock": products.filter(stock__gt=0, stock__lte=F("low_level")).count(),
        },
        "rows": [{"id": p.pk, "title": p.title, "sku": p.sku, "stock": p.stock, "variants": "، ".join(f"{v.label}: {v.stock}" for v in p.variants.all())} for p in low],
    }


def payments_report(date_range: DateRange) -> list[dict[str, Any]]:
    """Payments by gateway and outcome; money of orders that were cancelled later goes back, so it is not counted."""
    rows = (
        Payment.objects.filter(created_at__date__gte=date_range.start, created_at__date__lte=date_range.end)
        .exclude(status=PaymentStatus.PAID, order__status=OrderStatus.CANCELLED)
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


def live_counters(allowed: Callable[[str], bool] = lambda codename: True) -> dict[str, int]:
    """Not period-bound: what needs attention right now (tickets and feedback count only until staff answer).

    Only the counters of sections `allowed` (a permission test) opens are computed and returned.
    """
    from apps.tickets.selectors.tickets import with_overdue

    counters: dict[str, tuple[str, QuerySet[Any]]] = {
        "orders_to_process": (ORDER_VIEW, Order.objects.filter(status=OrderStatus.PAID)),
        "open_tickets": (TICKET_VIEW, Ticket.objects.filter(status__in=(TicketStatus.OPEN, TicketStatus.CUSTOMER_REPLY))),
        "overdue_tickets": (TICKET_VIEW, with_overdue(Ticket.objects.all()).filter(is_overdue=True)),
        "low_stock": (INVENTORY_VIEW, with_low_level(Product.objects.filter(is_active=True)).filter(stock__lte=F("low_level"))),
        "pending_reviews": (REVIEW_MODERATE, Review.objects.filter(status=ModerationStatus.PENDING)),
        "pending_buyer_photos": (BUYER_PHOTO_MODERATE, PhotoSubmission.objects.filter(status=ModerationStatus.PENDING)),
        "pending_questions": (QA_MODERATE, Question.objects.filter(status=ModerationStatus.PENDING)),
        "pending_comments": (COMMENT_MODERATE, ArticleComment.objects.filter(status=ModerationStatus.PENDING)),
        "new_feedback": (FEEDBACK_MANAGE, Feedback.objects.filter(status=FeedbackStatus.NEW, responded_at__isnull=True)),
        "pending_returns": (RETURN_VIEW, ReturnRequest.objects.filter(status=ReturnStatus.REQUESTED)),
        "cancellations_to_refund": (ORDER_VIEW, OrderCancellation.objects.filter(refund_status=CancellationRefundStatus.PENDING)),
        "returns_to_refund": (RETURN_VIEW, ReturnRequest.objects.filter(status=ReturnStatus.RECEIVED)),
    }
    return {key: queryset.count() for key, (codename, queryset) in counters.items() if allowed(codename)}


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


def returns_report(date_range: DateRange) -> dict[str, Any]:
    """Return requests opened in the range: how many, how much was refunded, and why customers return goods."""
    start, end = _bounds(date_range)
    requests = ReturnRequest.objects.filter(created_at__gte=start, created_at__lte=end)
    refunded = requests.filter(status=ReturnStatus.REFUNDED)
    sold_units = int(paid_items(date_range).aggregate(units=Sum("quantity"))["units"] or 0)
    returned_units = int(refunded.aggregate(units=Sum("items__accepted_quantity"))["units"] or 0)
    reasons = (
        ReturnItem.objects.filter(request__in=requests).values("reason_title")
        .annotate(requests=Count("request", distinct=True), units=Sum("quantity")).order_by("-units")
    )
    return {
        "summary": {
            "requests": requests.count(),
            "open": requests.filter(status__in=(ReturnStatus.REQUESTED, ReturnStatus.APPROVED, ReturnStatus.RECEIVED)).count(),
            "refunded": refunded.count(),
            "rejected": requests.filter(status=ReturnStatus.REJECTED).count(),
            "refunded_amount": int(refunded.aggregate(total=Sum("refund_amount"))["total"] or 0),
            "returned_units": returned_units,
            "return_rate": round(returned_units / sold_units * 100, 1) if sold_units else 0.0,
        },
        "rows": [{"reason": row["reason_title"], "requests": row["requests"], "units": int(row["units"] or 0)} for row in reasons],
    }
