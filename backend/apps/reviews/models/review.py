from django.conf import settings
from django.db import models
from django.db.models import Q

from apps.common.models import ModeratedModel


class Review(ModeratedModel):
    """A customer's rating and written opinion about one product (one per user and product)."""

    product = models.ForeignKey("catalog.Product", on_delete=models.CASCADE, related_name="reviews")
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="reviews")
    rating = models.PositiveSmallIntegerField()
    title = models.CharField(max_length=100, blank=True)
    body = models.TextField(max_length=2000, blank=True)
    pros = models.JSONField(default=list, blank=True)
    cons = models.JSONField(default=list, blank=True)
    recommend = models.BooleanField(null=True, blank=True)
    is_verified_purchase = models.BooleanField(default=False)
    helpful_count = models.PositiveIntegerField(default=0, db_index=True)
    admin_reply = models.TextField(max_length=1000, blank=True)
    admin_replied_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ("-created_at", "-id")
        constraints = [
            models.UniqueConstraint(fields=["product", "user"], name="uniq_review_per_user_product"),
            models.CheckConstraint(condition=Q(rating__gte=1, rating__lte=5), name="review_rating_1_to_5"),
        ]
        indexes = [
            models.Index(fields=["product", "status", "-created_at"], name="review_product_status_idx"),
            models.Index(fields=["product", "status", "rating"], name="review_product_rating_idx"),
        ]

    def __str__(self) -> str:
        return f"{self.product_id}:{self.rating}"


class ReviewVote(models.Model):
    """A user's 'this review helped me' vote."""

    review = models.ForeignKey(Review, on_delete=models.CASCADE, related_name="votes")
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="+")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [models.UniqueConstraint(fields=["review", "user"], name="uniq_review_vote")]
