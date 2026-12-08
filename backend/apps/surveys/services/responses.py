from typing import Any

from django.db import IntegrityError, transaction

from apps.accounts.models import User
from apps.common import messages
from apps.common.exceptions import DomainError
from apps.common.text import clean_text
from apps.surveys.models import CHOICE_KINDS, QuestionKind, Survey, SurveyAnswer, SurveyQuestion, SurveyResponse


def _answer_rows(question: SurveyQuestion, item: dict[str, Any]) -> list[dict[str, Any]]:
    """Validate one answer against its question and return the SurveyAnswer field dicts to store."""
    if question.kind in CHOICE_KINDS:
        valid = {option.pk for option in question.options.all()}
        chosen = list(dict.fromkeys(item.get("options") or []))
        if not set(chosen) <= valid or (question.kind == QuestionKind.SINGLE and len(chosen) > 1):
            raise DomainError(messages.SURVEY_BAD_ANSWER)
        return [{"option_id": pk} for pk in chosen]
    if question.kind == QuestionKind.RATING:
        rating = item.get("rating")
        return [] if rating is None else [{"rating": rating}]
    text = clean_text(item.get("text") or "")
    return [{"text": text}] if text else []


@transaction.atomic
def submit_response(survey: Survey, user: User, answers: list[dict[str, Any]]) -> SurveyResponse:
    """Store a user's answers after checking the survey is open, each answer fits its question and required ones exist."""
    if not survey.is_open:
        raise DomainError(messages.SURVEY_NOT_OPEN)
    questions = {question.pk: question for question in survey.questions.prefetch_related("options")}
    by_question: dict[int, dict[str, Any]] = {}
    for item in answers:
        if item["question"] not in questions or item["question"] in by_question:
            raise DomainError(messages.SURVEY_BAD_ANSWER)
        by_question[item["question"]] = item
    try:
        response = SurveyResponse.objects.create(survey=survey, user=user)
    except IntegrityError as error:
        raise DomainError(messages.SURVEY_ALREADY_ANSWERED, 409) from error
    for question in questions.values():
        rows = _answer_rows(question, by_question.get(question.pk, {}))
        if question.is_required and not rows:
            raise DomainError(messages.SURVEY_REQUIRED_MISSING)
        SurveyAnswer.objects.bulk_create(SurveyAnswer(response=response, question=question, **row) for row in rows)
    return response
