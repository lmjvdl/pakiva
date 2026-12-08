from rest_framework import serializers

from apps.common.models import ModerationStatus
from apps.common.text import PublicTextField
from apps.qa.models import Answer, Question
from apps.utils.helper_functions import public_display_name

STORE_NAME = "فروشگاه هوم‌پلاس"


class QuestionWriteSerializer(serializers.Serializer):
    body = PublicTextField(min_length=8, max_length=500)


class AnswerWriteSerializer(serializers.Serializer):
    body = PublicTextField(min_length=3, max_length=1000)


class AnswerSerializer(serializers.ModelSerializer):
    author_name = serializers.SerializerMethodField()

    class Meta:
        model = Answer
        fields = ("id", "author_name", "body", "is_staff", "is_buyer", "helpful_count", "created_at")

    def get_author_name(self, obj: Answer) -> str:
        return STORE_NAME if obj.is_staff else public_display_name(obj.user)


class QuestionSerializer(serializers.ModelSerializer):
    author_name = serializers.SerializerMethodField()
    answers = serializers.SerializerMethodField()
    answers_total = serializers.IntegerField(read_only=True, default=0)

    class Meta:
        model = Question
        fields = ("id", "author_name", "body", "created_at", "answers_total", "answers")

    def get_author_name(self, obj: Question) -> str:
        return public_display_name(obj.user)

    def get_answers(self, obj: Question) -> list[dict]:
        approved = [a for a in obj.answers.all() if a.status == ModerationStatus.APPROVED]
        approved.sort(key=lambda a: (not a.is_staff, -a.helpful_count, a.created_at))
        return AnswerSerializer(approved, many=True).data


class OwnQuestionSerializer(QuestionSerializer):
    status_label = serializers.CharField(source="get_status_display")

    class Meta(QuestionSerializer.Meta):
        fields = (*QuestionSerializer.Meta.fields, "status", "status_label", "rejection_reason")


class OwnAnswerSerializer(AnswerSerializer):
    status_label = serializers.CharField(source="get_status_display")

    class Meta(AnswerSerializer.Meta):
        fields = (*AnswerSerializer.Meta.fields, "status", "status_label", "rejection_reason")


class AdminAnswerSerializer(OwnAnswerSerializer):
    user = serializers.SerializerMethodField()

    class Meta(OwnAnswerSerializer.Meta):
        fields = (*OwnAnswerSerializer.Meta.fields, "user", "moderated_at")

    def get_user(self, obj: Answer) -> dict:
        return {"id": obj.user_id, "mobile": obj.user.mobile, "name": obj.user.get_full_name()}


class AdminQuestionSerializer(serializers.ModelSerializer):
    product = serializers.SerializerMethodField()
    user = serializers.SerializerMethodField()
    status_label = serializers.CharField(source="get_status_display")
    answers_total = serializers.IntegerField(read_only=True, default=0)
    pending_answers = serializers.IntegerField(read_only=True, default=0)
    answers = AdminAnswerSerializer(many=True, read_only=True)

    class Meta:
        model = Question
        fields = (
            "id", "body", "status", "status_label", "rejection_reason", "created_at", "moderated_at", "product", "user",
            "answers_total", "pending_answers", "answers",
        )

    def get_product(self, obj: Question) -> dict:
        return {"id": obj.product_id, "title": obj.product.title, "slug": obj.product.slug}

    def get_user(self, obj: Question) -> dict:
        return {"id": obj.user_id, "mobile": obj.user.mobile, "name": obj.user.get_full_name()}
