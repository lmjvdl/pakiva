from rest_framework import serializers

from apps.accounts.validators.mobile import validate_iranian_mobile
from apps.common.text import PublicTextField, clean_text
from apps.feedback.models import Feedback, FeedbackKind, FeedbackStatus, FeedbackTopic
from apps.utils.helper_functions import normalize_digits


class FeedbackCreateSerializer(serializers.Serializer):
    kind = serializers.ChoiceField(choices=FeedbackKind.choices)
    topic = serializers.ChoiceField(choices=FeedbackTopic.choices, default=FeedbackTopic.OTHER)
    message = PublicTextField(min_length=15, max_length=2000)
    satisfaction = serializers.IntegerField(min_value=1, max_value=5, required=False, allow_null=True)
    name = serializers.CharField(max_length=80, required=False, allow_blank=True)
    mobile = serializers.CharField(max_length=20, required=False, allow_blank=True)
    email = serializers.EmailField(required=False, allow_blank=True)
    website = serializers.CharField(required=False, allow_blank=True, max_length=200)

    def validate_name(self, value: str) -> str:
        return clean_text(value)

    def validate_mobile(self, value: str) -> str:
        value = normalize_digits(value).strip()
        if value:
            validate_iranian_mobile(value)
        return value


class FeedbackSerializer(serializers.ModelSerializer):
    """What a sender sees about their own submission."""

    kind_label = serializers.CharField(source="get_kind_display")
    topic_label = serializers.CharField(source="get_topic_display")
    status_label = serializers.CharField(source="get_status_display")

    class Meta:
        model = Feedback
        fields = (
            "code", "kind", "kind_label", "topic", "topic_label", "message", "status", "status_label",
            "response", "responded_at", "created_at",
        )


class AdminFeedbackSerializer(FeedbackSerializer):
    user = serializers.SerializerMethodField()

    class Meta(FeedbackSerializer.Meta):
        fields = (
            "id", *FeedbackSerializer.Meta.fields, "satisfaction", "name", "mobile", "email", "admin_note", "user",
        )

    def get_user(self, obj: Feedback) -> dict | None:
        return {"id": obj.user_id, "mobile": obj.user.mobile, "name": obj.user.get_full_name()} if obj.user_id else None


class AdminFeedbackUpdateSerializer(serializers.Serializer):
    status = serializers.ChoiceField(choices=FeedbackStatus.choices, required=False)
    admin_note = serializers.CharField(max_length=1000, required=False, allow_blank=True)
    response = PublicTextField(max_length=1000, required=False, allow_blank=True)
