from django.db.models import Prefetch, QuerySet

from apps.articles.models import Article, ArticleStatus
from apps.comments.models import ArticleComment
from apps.common.models import ModerationStatus


def published_article(slug: str) -> Article | None:
    return Article.objects.filter(slug=slug, status=ArticleStatus.PUBLISHED).first()


def public_comments(article: Article) -> QuerySet[ArticleComment]:
    """Approved top-level comments (newest first) with their approved replies (oldest first)."""
    replies = ArticleComment.objects.filter(status=ModerationStatus.APPROVED).select_related("user")
    return (
        ArticleComment.objects.filter(article=article, parent__isnull=True, status=ModerationStatus.APPROVED)
        .select_related("user")
        .prefetch_related(Prefetch("replies", queryset=replies))
        .order_by("-created_at", "-id")
    )


def admin_comments() -> QuerySet[ArticleComment]:
    return ArticleComment.objects.select_related("user", "article", "parent")
