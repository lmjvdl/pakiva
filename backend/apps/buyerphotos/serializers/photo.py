from rest_framework import serializers

from apps.buyerphotos.models import PhotoSubmission, SubmissionPhoto
from apps.common.text import PublicTextField
from apps.utils.helper_functions import public_display_name


class SubmissionWriteSerializer(serializers.Serializer):
    """Multipart body: photos arrive as repeated `photos` files; `captions` repeat in the same order."""

    captions = serializers.ListField(child=PublicTextField(max_length=200, allow_blank=True), required=False, max_length=4)


class PublicPhotoSerializer(serializers.ModelSerializer):
    """One approved buyer photo with its description and the buyer's public name."""

    author_name = serializers.SerializerMethodField()
    created_at = serializers.DateTimeField(source="submission.created_at")

    class Meta:
        model = SubmissionPhoto
        fields = ("id", "image", "caption", "author_name", "created_at")

    def get_author_name(self, obj: SubmissionPhoto) -> str:
        return public_display_name(obj.submission.user)


class SubmissionPhotoSerializer(serializers.ModelSerializer):
    class Meta:
        model = SubmissionPhoto
        fields = ("id", "image", "caption")


class OwnSubmissionSerializer(serializers.ModelSerializer):
    """The author's own submission with its moderation state."""

    status_label = serializers.CharField(source="get_status_display")
    photos = SubmissionPhotoSerializer(many=True, read_only=True)

    class Meta:
        model = PhotoSubmission
        fields = ("id", "status", "status_label", "rejection_reason", "created_at", "photos")


class AdminSubmissionSerializer(OwnSubmissionSerializer):
    product = serializers.SerializerMethodField()
    user = serializers.SerializerMethodField()

    class Meta(OwnSubmissionSerializer.Meta):
        fields = (*OwnSubmissionSerializer.Meta.fields, "product", "user", "moderated_at")

    def get_product(self, obj: PhotoSubmission) -> dict:
        return {"id": obj.product_id, "title": obj.product.title, "slug": obj.product.slug}

    def get_user(self, obj: PhotoSubmission) -> dict:
        return {"id": obj.user_id, "mobile": obj.user.mobile, "name": obj.user.get_full_name()}
