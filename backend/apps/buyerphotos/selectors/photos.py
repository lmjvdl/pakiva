from django.db.models import QuerySet

from apps.buyerphotos.models import PhotoSubmission, SubmissionPhoto
from apps.catalog.models import Product
from apps.common.models import ModerationStatus


def public_photos(product: Product) -> QuerySet[SubmissionPhoto]:
    """Photos of approved submissions, newest submission first."""
    return (
        SubmissionPhoto.objects.filter(submission__product=product, submission__status=ModerationStatus.APPROVED)
        .select_related("submission__user")
        .order_by("-submission__created_at", "-submission_id", "sort_order", "id")
    )


def user_photo_count(user, product: Product) -> int:
    """Photos the user has on the product that count against their limit (pending or approved)."""
    return (
        SubmissionPhoto.objects.filter(submission__user=user, submission__product=product)
        .exclude(submission__status=ModerationStatus.REJECTED)
        .count()
    )


def user_submissions(user, product: Product) -> QuerySet[PhotoSubmission]:
    return PhotoSubmission.objects.filter(user=user, product=product).prefetch_related("photos")


def admin_submissions() -> QuerySet[PhotoSubmission]:
    return PhotoSubmission.objects.select_related("user", "product").prefetch_related("photos")
