from django.conf import settings
from django.db import models

from apps.common.models import ModeratedModel


class Question(ModeratedModel):
    """A shopper's public question about a product."""

    product = models.ForeignKey("catalog.Product", on_delete=models.CASCADE, related_name="questions")
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="questions")
    body = models.TextField(max_length=500)

    class Meta:
        ordering = ("-created_at", "-id")
        indexes = [models.Index(fields=["product", "status", "-created_at"], name="question_product_status_idx")]

    def __str__(self) -> str:
        return self.body[:40]


class Answer(ModeratedModel):
    """An answer to a question: from the store (official, `is_staff`) or from another shopper."""

    question = models.ForeignKey(Question, on_delete=models.CASCADE, related_name="answers")
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="answers")
    body = models.TextField(max_length=1000)
    is_staff = models.BooleanField(default=False)
    is_buyer = models.BooleanField(default=False)
    helpful_count = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ("-is_staff", "-helpful_count", "created_at")
        indexes = [models.Index(fields=["question", "status"], name="answer_question_status_idx")]


class AnswerVote(models.Model):
    answer = models.ForeignKey(Answer, on_delete=models.CASCADE, related_name="votes")
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="+")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [models.UniqueConstraint(fields=["answer", "user"], name="uniq_answer_vote")]
