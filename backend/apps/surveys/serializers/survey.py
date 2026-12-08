from rest_framework import serializers

from apps.common import messages
from apps.surveys.models import CHOICE_KINDS, QuestionKind, Survey, SurveyOption, SurveyQuestion


class OptionSerializer(serializers.ModelSerializer):
    class Meta:
        model = SurveyOption
        fields = ("id", "text")


class QuestionSerializer(serializers.ModelSerializer):
    options = OptionSerializer(many=True, read_only=True)

    class Meta:
        model = SurveyQuestion
        fields = ("id", "text", "kind", "is_required", "options")


class SurveyListSerializer(serializers.ModelSerializer):
    state = serializers.SerializerMethodField()
    responses_total = serializers.IntegerField(read_only=True, default=0)

    class Meta:
        model = Survey
        fields = ("id", "title", "slug", "description", "starts_at", "ends_at", "show_results", "state", "responses_total")

    def get_state(self, obj: Survey) -> str:
        return "ended" if obj.has_ended else "open"


class SurveyDetailSerializer(SurveyListSerializer):
    questions = QuestionSerializer(many=True, read_only=True)

    class Meta(SurveyListSerializer.Meta):
        fields = (*SurveyListSerializer.Meta.fields, "questions")


class AnswerInputSerializer(serializers.Serializer):
    question = serializers.IntegerField()
    options = serializers.ListField(child=serializers.IntegerField(), required=False, max_length=20)
    rating = serializers.IntegerField(min_value=1, max_value=5, required=False, allow_null=True)
    text = serializers.CharField(required=False, allow_blank=True, max_length=1000)


class SubmitSerializer(serializers.Serializer):
    answers = AnswerInputSerializer(many=True, max_length=50)


class OptionWriteSerializer(serializers.Serializer):
    id = serializers.IntegerField(required=False)
    text = serializers.CharField(max_length=150)


class QuestionWriteSerializer(serializers.Serializer):
    id = serializers.IntegerField(required=False)
    text = serializers.CharField(max_length=300)
    kind = serializers.ChoiceField(choices=QuestionKind.choices)
    is_required = serializers.BooleanField(default=True)
    options = OptionWriteSerializer(many=True, required=False)

    def validate(self, attrs: dict) -> dict:
        if attrs["kind"] in CHOICE_KINDS and len(attrs.get("options", [])) < 2:
            raise serializers.ValidationError(messages.SURVEY_CHOICE_NEEDS_OPTIONS)
        return attrs


class SurveyWriteSerializer(serializers.Serializer):
    """Whole-survey payload for the admin builder."""

    title = serializers.CharField(max_length=150)
    slug = serializers.SlugField(max_length=170, allow_unicode=True)
    description = serializers.CharField(max_length=1000, required=False, allow_blank=True)
    thank_you_message = serializers.CharField(max_length=200, required=False, allow_blank=True)
    is_active = serializers.BooleanField(default=False)
    starts_at = serializers.DateTimeField(required=False, allow_null=True)
    ends_at = serializers.DateTimeField(required=False, allow_null=True)
    show_results = serializers.BooleanField(default=True)
    is_featured = serializers.BooleanField(default=False)
    sort_order = serializers.IntegerField(min_value=0, required=False, default=0)
    questions = QuestionWriteSerializer(many=True)

    def validate_questions(self, value: list) -> list:
        if not value:
            raise serializers.ValidationError(messages.SURVEY_NEEDS_QUESTIONS)
        return value

    def validate_slug(self, value: str) -> str:
        queryset = Survey.objects.filter(slug=value)
        if self.context.get("survey") is not None:
            queryset = queryset.exclude(pk=self.context["survey"].pk)
        if queryset.exists():
            raise serializers.ValidationError("این نامک قبلاً استفاده شده است.")
        return value

    def validate(self, attrs: dict) -> dict:
        starts, ends = attrs.get("starts_at"), attrs.get("ends_at")
        if starts and ends and ends <= starts:
            raise serializers.ValidationError({"ends_at": messages.SURVEY_BAD_DATES})
        return attrs


class AdminSurveyListSerializer(serializers.ModelSerializer):
    responses_total = serializers.IntegerField(read_only=True)
    questions_total = serializers.IntegerField(read_only=True)
    state = serializers.SerializerMethodField()

    class Meta:
        model = Survey
        fields = (
            "id", "title", "slug", "is_active", "is_featured", "starts_at", "ends_at", "state",
            "responses_total", "questions_total", "created_at",
        )

    def get_state(self, obj: Survey) -> str:
        if not obj.is_active:
            return "draft"
        if not obj.has_started:
            return "scheduled"
        return "ended" if obj.has_ended else "open"


class AdminSurveyDetailSerializer(AdminSurveyListSerializer):
    questions = QuestionSerializer(many=True, read_only=True)

    class Meta(AdminSurveyListSerializer.Meta):
        fields = (
            *AdminSurveyListSerializer.Meta.fields, "description", "thank_you_message", "show_results", "sort_order", "questions",
        )
