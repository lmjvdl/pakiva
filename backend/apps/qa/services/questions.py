from django.db import transaction

from apps.accounts.models import User
from apps.catalog.models import Product
from apps.common import messages
from apps.common.exceptions import DomainError
from apps.common.models import ModerationStatus
from apps.common.realtime import publish_event
from apps.common.moderation import initial_status
from apps.qa.models import Answer, AnswerVote, Question
from apps.reviews.selectors.reviews import has_purchased


def _reject_duplicate(exists: bool) -> None:
    if exists:
        raise DomainError(messages.TEXT_DUPLICATE, 409)


def ask_question(user: User, product: Product, body: str) -> Question:
    _reject_duplicate(Question.objects.filter(user=user, product=product, body=body).exists())
    question = Question.objects.create(user=user, product=product, body=body, status=initial_status())
    if question.status == ModerationStatus.PENDING:
        publish_event("pending_questions", f"پرسش جدید برای «{product.title}»")
    return question


def post_answer(user: User, question: Question, body: str) -> Answer:
    """A shopper's answer. Answers to unpublished questions are refused."""
    if question.status != ModerationStatus.APPROVED:
        raise DomainError(messages.QUESTION_NOT_OPEN)
    _reject_duplicate(Answer.objects.filter(user=user, question=question, body=body).exists())
    return Answer.objects.create(
        user=user, question=question, body=body, status=initial_status(), is_buyer=has_purchased(user, question.product),
    )


def post_staff_answer(user: User, question: Question, body: str) -> Answer:
    """The store's official answer: published at once and pins the question as answered."""
    answer = Answer.objects.create(
        user=user, question=question, body=body, is_staff=True, status=ModerationStatus.APPROVED,
    )
    if question.status == ModerationStatus.PENDING:
        question.status = ModerationStatus.APPROVED
        question.save(update_fields=["status", "updated_at"])
    return answer


@transaction.atomic
def set_helpful(answer: Answer, user: User, helpful: bool) -> Answer:
    if answer.user_id == user.pk:
        raise DomainError(messages.ANSWER_OWN_VOTE)
    if answer.status != ModerationStatus.APPROVED:
        raise DomainError(messages.ANSWER_NOT_VOTABLE)
    if helpful:
        AnswerVote.objects.get_or_create(answer=answer, user=user)
    else:
        AnswerVote.objects.filter(answer=answer, user=user).delete()
    answer.helpful_count = answer.votes.count()
    answer.save(update_fields=["helpful_count"])
    return answer
