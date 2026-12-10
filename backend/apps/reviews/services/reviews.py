from typing import Any

from django.db import IntegrityError, transaction
from django.utils import timezone

from apps.accounts.models import User
from apps.catalog.models import Product
from apps.common import messages
from apps.common.exceptions import DomainError
from apps.common.models import ModerationStatus
from apps.common.realtime import publish_event
from apps.common.moderation import initial_status
from apps.reviews.models import Review, ReviewVote
from apps.reviews.selectors.reviews import has_purchased

CONTENT_FIELDS = ("rating", "title", "body", "pros", "cons", "recommend")


def create_review(user: User, product: Product, data: dict[str, Any]) -> Review:
    """Store a new review; it is public immediately only when auto-approval is on."""
    try:
        with transaction.atomic():
            review = Review.objects.create(
                user=user, product=product, status=initial_status(), is_verified_purchase=has_purchased(user, product),
                **{field: data[field] for field in CONTENT_FIELDS if field in data},
            )
    except IntegrityError as error:
        raise DomainError(messages.REVIEW_EXISTS, 409) from error
    if review.status == ModerationStatus.PENDING:
        publish_event("pending_reviews", f"دیدگاه جدید برای «{product.title}»")
    return review


def update_review(review: Review, data: dict[str, Any]) -> Review:
    """Edit own review; an edit sends it through moderation again."""
    for field in CONTENT_FIELDS:
        if field in data:
            setattr(review, field, data[field])
    review.status, review.rejection_reason, review.moderated_at = initial_status(), "", None
    review.is_verified_purchase = has_purchased(review.user, review.product)
    review.save()
    return review


def _recount(review: Review) -> None:
    review.helpful_count = review.votes.count()
    review.save(update_fields=["helpful_count"])


@transaction.atomic
def set_helpful(review: Review, user: User, helpful: bool) -> Review:
    """Add or remove the user's 'helpful' vote on a published review (not on their own)."""
    if review.user_id == user.pk:
        raise DomainError(messages.REVIEW_OWN_VOTE)
    if review.status != ModerationStatus.APPROVED:
        raise DomainError(messages.REVIEW_NOT_VOTABLE)
    if helpful:
        ReviewVote.objects.get_or_create(review=review, user=user)
    else:
        ReviewVote.objects.filter(review=review, user=user).delete()
    _recount(review)
    return review


def set_reply(review: Review, text: str) -> Review:
    """Store (or clear, with empty text) the store's public reply."""
    review.admin_reply = text
    review.admin_replied_at = timezone.now() if text else None
    review.save(update_fields=["admin_reply", "admin_replied_at", "updated_at"])
    return review
