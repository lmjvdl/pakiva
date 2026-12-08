from django.db.models import Avg, Count, Q, QuerySet

from apps.catalog.models import Product
from apps.common.models import ModerationStatus
from apps.orders.models import OrderItem, OrderStatus
from apps.reviews.models import Review

PURCHASED_STATUSES = (OrderStatus.PAID, OrderStatus.PROCESSING, OrderStatus.PACKING, OrderStatus.SHIPPED, OrderStatus.DELIVERED)
SORTS = {
    "newest": ("-created_at", "-id"),
    "helpful": ("-helpful_count", "-created_at"),
    "highest": ("-rating", "-created_at"),
    "lowest": ("rating", "-created_at"),
}


def public_reviews(product: Product, *, sort: str = "newest", rating: int | None = None) -> QuerySet[Review]:
    """Approved reviews of a product, sorted and optionally limited to one star level."""
    queryset = Review.objects.filter(product=product, status=ModerationStatus.APPROVED).select_related("user")
    if rating:
        queryset = queryset.filter(rating=rating)
    return queryset.order_by(*SORTS.get(sort, SORTS["newest"]))


def rating_summary(product: Product) -> dict:
    """Average, count, per-star distribution and recommendation share over approved reviews."""
    stars = {f"s{n}": Count("id", filter=Q(rating=n)) for n in range(1, 6)}
    data = Review.objects.filter(product=product, status=ModerationStatus.APPROVED).aggregate(
        average=Avg("rating"), count=Count("id"),
        yes=Count("id", filter=Q(recommend=True)), no=Count("id", filter=Q(recommend=False)), **stars,
    )
    opinions = data["yes"] + data["no"]
    return {
        "average": round(float(data["average"]), 1) if data["average"] is not None else 0.0,
        "count": data["count"],
        "distribution": {str(n): data[f"s{n}"] for n in range(5, 0, -1)},
        "recommend_percent": round(data["yes"] * 100 / opinions) if opinions else None,
    }


def has_purchased(user, product: Product) -> bool:
    """True when the user has a paid (not cancelled) order containing the product."""
    return OrderItem.objects.filter(order__user=user, order__status__in=PURCHASED_STATUSES, product=product).exists()


def user_review(user, product: Product) -> Review | None:
    return Review.objects.filter(user=user, product=product).first()


def voted_review_ids(user, product: Product) -> list[int]:
    return list(Review.objects.filter(product=product, votes__user=user).values_list("id", flat=True))


def admin_reviews() -> QuerySet[Review]:
    return Review.objects.select_related("user", "product")
