from django.db.models import Avg, Count, Q, QuerySet
from django.utils import timezone

from apps.surveys.models import CHOICE_KINDS, QuestionKind, Survey, SurveyAnswer, SurveyQuestion, SurveyResponse

TEXT_ANSWER_LIMIT = 200


def public_surveys() -> QuerySet[Survey]:
    """Published surveys that have started (running or finished), with questions and options."""
    now = timezone.now()
    return (
        Survey.objects.filter(is_active=True).filter(Q(starts_at__isnull=True) | Q(starts_at__lte=now))
        .prefetch_related("questions__options")
        .annotate(responses_total=Count("responses", distinct=True))
        .order_by("sort_order", "-created_at")
    )


def featured_survey() -> Survey | None:
    """The running survey to promote on the home page."""
    now = timezone.now()
    return (
        public_surveys().filter(is_featured=True).filter(Q(ends_at__isnull=True) | Q(ends_at__gt=now)).first()
    )


def has_responded(user, survey: Survey) -> bool:
    return SurveyResponse.objects.filter(survey=survey, user=user).exists()


def admin_surveys() -> QuerySet[Survey]:
    return Survey.objects.annotate(
        responses_total=Count("responses", distinct=True), questions_total=Count("questions", distinct=True)
    ).order_by("sort_order", "-created_at")


def _choice_result(question: SurveyQuestion) -> dict:
    counts = dict(
        SurveyAnswer.objects.filter(question=question, option__isnull=False).values_list("option").annotate(n=Count("id"))
    )
    respondents = SurveyAnswer.objects.filter(question=question).values("response").distinct().count()
    options = [
        {
            "id": option.pk, "text": option.text, "count": counts.get(option.pk, 0),
            "percent": round(counts.get(option.pk, 0) * 100 / respondents) if respondents else 0,
        }
        for option in question.options.all()
    ]
    return {"respondents": respondents, "options": options}


def _rating_result(question: SurveyQuestion) -> dict:
    stars = {f"s{n}": Count("id", filter=Q(rating=n)) for n in range(1, 6)}
    data = SurveyAnswer.objects.filter(question=question, rating__isnull=False).aggregate(average=Avg("rating"), total=Count("id"), **stars)
    return {
        "respondents": data["total"],
        "average": round(float(data["average"]), 1) if data["average"] is not None else 0.0,
        "distribution": {str(n): data[f"s{n}"] for n in range(5, 0, -1)},
    }


def _text_result(question: SurveyQuestion, include_text: bool) -> dict:
    answers = SurveyAnswer.objects.filter(question=question).exclude(text="")
    result: dict = {"respondents": answers.count()}
    if include_text:
        result["answers"] = list(answers.order_by("-response__created_at").values_list("text", flat=True)[:TEXT_ANSWER_LIMIT])
    return result


def survey_results(survey: Survey, *, include_text: bool = False) -> dict:
    """Aggregated results per question. Free-text answers are included for staff only."""
    questions = []
    for question in survey.questions.all():
        if question.kind in CHOICE_KINDS:
            body = _choice_result(question)
        elif question.kind == QuestionKind.RATING:
            body = _rating_result(question)
        else:
            body = _text_result(question, include_text)
        questions.append({"id": question.pk, "text": question.text, "kind": question.kind, **body})
    return {"responses_total": survey.responses.count(), "questions": questions}


def export_rows(survey: Survey) -> tuple[list[dict[str, str]], list[dict]]:
    """CSV columns and one row per response (multi-choice answers joined with a separator)."""
    questions = list(survey.questions.all())
    columns = [{"key": "created_at", "label": "تاریخ"}, {"key": "mobile", "label": "موبایل"}] + [
        {"key": f"q{q.pk}", "label": q.text} for q in questions
    ]
    rows = []
    for response in survey.responses.select_related("user").prefetch_related("answers__option"):
        row = {"created_at": response.created_at.strftime("%Y-%m-%d %H:%M"), "mobile": response.user.mobile or ""}
        for question in questions:
            values = []
            for answer in response.answers.all():
                if answer.question_id != question.pk:
                    continue
                values.append(answer.option.text if answer.option else (str(answer.rating) if answer.rating else answer.text))
            row[f"q{question.pk}"] = " | ".join(values)
        rows.append(row)
    return columns, rows
