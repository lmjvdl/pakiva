from typing import Any

from django.db import transaction

from apps.common import messages
from apps.common.exceptions import DomainError
from apps.surveys.models import Survey, SurveyOption, SurveyQuestion

SURVEY_FIELDS = ("title", "slug", "description", "thank_you_message", "is_active", "starts_at", "ends_at", "show_results", "is_featured", "sort_order")


def _sync_options(question: SurveyQuestion, options: list[dict[str, Any]]) -> None:
    keep: list[int] = []
    for position, data in enumerate(options):
        option = SurveyOption.objects.filter(pk=data.get("id"), question=question).first() or SurveyOption(question=question)
        option.text, option.sort_order = data["text"], position
        option.save()
        keep.append(option.pk)
    question.options.exclude(pk__in=keep).delete()


def _sync_questions(survey: Survey, questions: list[dict[str, Any]]) -> None:
    keep: list[int] = []
    for position, data in enumerate(questions):
        question = SurveyQuestion.objects.filter(pk=data.get("id"), survey=survey).first() or SurveyQuestion(survey=survey)
        if question.pk and question.kind != data["kind"] and question.answers.exists():
            raise DomainError(messages.SURVEY_KIND_LOCKED)
        question.text, question.kind, question.is_required, question.sort_order = data["text"], data["kind"], data["is_required"], position
        question.save()
        _sync_options(question, data.get("options", []) if data["kind"] in ("single", "multiple") else [])
        keep.append(question.pk)
    survey.questions.exclude(pk__in=keep).delete()


@transaction.atomic
def save_survey(survey: Survey | None, data: dict[str, Any]) -> Survey:
    """Create or update a survey with its questions and options in one step.

    Questions or options missing from the payload are deleted (their answers go with them);
    a question that already has answers cannot change kind.
    """
    survey = survey or Survey()
    for field in SURVEY_FIELDS:
        if field in data:
            setattr(survey, field, data[field])
    survey.save()
    if "questions" in data:
        _sync_questions(survey, data["questions"])
    return survey
