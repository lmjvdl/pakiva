from django.db.models import Count, Prefetch, Q, QuerySet

from apps.catalog.models import Product
from apps.common.models import ModerationStatus
from apps.qa.models import Answer, Question
from apps.reviews.selectors.reviews import has_purchased


def public_questions(product: Product) -> QuerySet[Question]:
    """Approved questions with their approved answers (official answer first), newest question first."""
    answers = Answer.objects.filter(status=ModerationStatus.APPROVED).select_related("user")
    return (
        Question.objects.filter(product=product, status=ModerationStatus.APPROVED)
        .select_related("user")
        .prefetch_related(Prefetch("answers", queryset=answers))
        .annotate(answers_total=Count("answers", filter=Q(answers__status=ModerationStatus.APPROVED)))
        .order_by("-created_at", "-id")
    )


def voted_answer_ids(user, product: Product) -> list[int]:
    return list(Answer.objects.filter(question__product=product, votes__user=user).values_list("id", flat=True))


def user_bought(user, product: Product) -> bool:
    return has_purchased(user, product)


def admin_questions() -> QuerySet[Question]:
    return Question.objects.select_related("user", "product").prefetch_related("answers__user").annotate(
        answers_total=Count("answers"), pending_answers=Count("answers", filter=Q(answers__status=ModerationStatus.PENDING)),
    ).order_by("-created_at", "-id")


def admin_answers() -> QuerySet[Answer]:
    return Answer.objects.select_related("user", "question__product")
