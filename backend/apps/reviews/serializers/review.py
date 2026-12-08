from rest_framework import serializers

from apps.common.text import PublicTextField
from apps.reviews.models import Review
from apps.utils.helper_functions import public_display_name

MAX_POINTS = 5


class _PointsField(serializers.ListField):
    """Short pros/cons bullet list."""

    def __init__(self, **kwargs) -> None:
        super().__init__(child=PublicTextField(max_length=80), max_length=MAX_POINTS, required=False, **kwargs)

    def to_internal_value(self, data) -> list[str]:
        return [item for item in super().to_internal_value(data) if item]


class ReviewWriteSerializer(serializers.Serializer):
    """Input for creating or editing a review. A review needs a rating; text is optional but, when given, meaningful."""

    rating = serializers.IntegerField(min_value=1, max_value=5)
    title = PublicTextField(max_length=100, required=False, allow_blank=True)
    body = PublicTextField(max_length=2000, required=False, allow_blank=True)
    pros = _PointsField()
    cons = _PointsField()
    recommend = serializers.BooleanField(required=False, allow_null=True)

    def validate_body(self, value: str) -> str:
        if value and len(value) < 10:
            raise serializers.ValidationError("متن دیدگاه باید دست‌کم ۱۰ نویسه باشد.")
        return value


class ReviewSerializer(serializers.ModelSerializer):
    """Public review card."""

    author_name = serializers.SerializerMethodField()

    class Meta:
        model = Review
        fields = (
            "id", "author_name", "rating", "title", "body", "pros", "cons", "recommend", "is_verified_purchase",
            "helpful_count", "admin_reply", "admin_replied_at", "created_at",
        )

    def get_author_name(self, obj: Review) -> str:
        return public_display_name(obj.user)


class OwnReviewSerializer(ReviewSerializer):
    """The author's own review, including its moderation state."""

    status_label = serializers.CharField(source="get_status_display")

    class Meta(ReviewSerializer.Meta):
        fields = (*ReviewSerializer.Meta.fields, "status", "status_label", "rejection_reason")


class AdminReviewSerializer(OwnReviewSerializer):
    product = serializers.SerializerMethodField()
    user = serializers.SerializerMethodField()

    class Meta(OwnReviewSerializer.Meta):
        fields = (*OwnReviewSerializer.Meta.fields, "product", "user", "moderated_at")

    def get_product(self, obj: Review) -> dict:
        return {"id": obj.product_id, "title": obj.product.title, "slug": obj.product.slug}

    def get_user(self, obj: Review) -> dict:
        return {"id": obj.user_id, "mobile": obj.user.mobile, "name": obj.user.get_full_name()}


class ReplySerializer(serializers.Serializer):
    reply = PublicTextField(max_length=1000, allow_blank=True)


class VoteSerializer(serializers.Serializer):
    helpful = serializers.BooleanField()
