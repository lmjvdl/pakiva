from django.conf import settings
from django.db import models
from django.utils import timezone

from apps.common.models import TimeStampedModel


class QuestionKind(models.TextChoices):
    SINGLE = "single", "تک‌انتخابی"
    MULTIPLE = "multiple", "چندانتخابی"
    RATING = "rating", "امتیاز (۱ تا ۵)"
    TEXT = "text", "پاسخ متنی"


CHOICE_KINDS = (QuestionKind.SINGLE, QuestionKind.MULTIPLE)


class Survey(TimeStampedModel):
    """A poll or questionnaire. Signed-in customers answer once."""

    title = models.CharField(max_length=150)
    slug = models.SlugField(max_length=170, unique=True, allow_unicode=True)
    description = models.TextField(max_length=1000, blank=True)
    thank_you_message = models.CharField(max_length=200, blank=True)
    is_active = models.BooleanField(default=False, db_index=True)
    starts_at = models.DateTimeField(null=True, blank=True)
    ends_at = models.DateTimeField(null=True, blank=True)
    show_results = models.BooleanField(default=True, help_text="Participants see aggregated results after answering.")
    is_featured = models.BooleanField(default=False, help_text="Highlighted on the home page.")
    sort_order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ("sort_order", "-created_at")

    def __str__(self) -> str:
        return self.title

    @property
    def has_started(self) -> bool:
        return self.starts_at is None or self.starts_at <= timezone.now()

    @property
    def has_ended(self) -> bool:
        return self.ends_at is not None and self.ends_at <= timezone.now()

    @property
    def is_open(self) -> bool:
        return self.is_active and self.has_started and not self.has_ended


class SurveyQuestion(models.Model):
    survey = models.ForeignKey(Survey, on_delete=models.CASCADE, related_name="questions")
    text = models.CharField(max_length=300)
    kind = models.CharField(max_length=10, choices=QuestionKind.choices, default=QuestionKind.SINGLE)
    is_required = models.BooleanField(default=True)
    sort_order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ("sort_order", "id")


class SurveyOption(models.Model):
    question = models.ForeignKey(SurveyQuestion, on_delete=models.CASCADE, related_name="options")
    text = models.CharField(max_length=150)
    sort_order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ("sort_order", "id")


class SurveyResponse(models.Model):
    """One user's completed submission."""

    survey = models.ForeignKey(Survey, on_delete=models.CASCADE, related_name="responses")
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="survey_responses")
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        constraints = [models.UniqueConstraint(fields=["survey", "user"], name="uniq_survey_response_per_user")]
        ordering = ("-created_at",)


class SurveyAnswer(models.Model):
    """One answered question: a chosen option (one row per option for multi-choice), a rating or free text."""

    response = models.ForeignKey(SurveyResponse, on_delete=models.CASCADE, related_name="answers")
    question = models.ForeignKey(SurveyQuestion, on_delete=models.CASCADE, related_name="answers")
    option = models.ForeignKey(SurveyOption, null=True, blank=True, on_delete=models.CASCADE, related_name="answers")
    rating = models.PositiveSmallIntegerField(null=True, blank=True)
    text = models.TextField(max_length=1000, blank=True)
