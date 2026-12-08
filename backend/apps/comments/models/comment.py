from django.conf import settings
from django.db import models

from apps.common.models import ModeratedModel


class ArticleComment(ModeratedModel):
    """A reader comment on an article; replies are one level deep (a reply targets a top-level comment)."""

    article = models.ForeignKey("articles.Article", on_delete=models.CASCADE, related_name="comments")
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="article_comments")
    parent = models.ForeignKey("self", null=True, blank=True, on_delete=models.CASCADE, related_name="replies")
    body = models.TextField(max_length=1500)
    is_staff = models.BooleanField(default=False)

    class Meta:
        ordering = ("created_at", "id")
        indexes = [models.Index(fields=["article", "status", "created_at"], name="comment_article_status_idx")]

    def __str__(self) -> str:
        return self.body[:40]
