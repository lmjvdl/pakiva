from apps.accounts.models import User
from apps.articles.models import Article
from apps.comments.models import ArticleComment
from apps.common import messages
from apps.common.exceptions import DomainError
from apps.common.models import ModerationStatus
from apps.common.moderation import initial_status
from apps.common.realtime import publish_event


def _top_level_parent(article: Article, parent_id: int | None) -> ArticleComment | None:
    if parent_id is None:
        return None
    parent = ArticleComment.objects.filter(
        pk=parent_id, article=article, parent__isnull=True, status=ModerationStatus.APPROVED
    ).first()
    if parent is None:
        raise DomainError(messages.COMMENT_BAD_PARENT)
    return parent


def add_comment(user: User, article: Article, body: str, parent_id: int | None = None) -> ArticleComment:
    parent = _top_level_parent(article, parent_id)
    if ArticleComment.objects.filter(user=user, article=article, body=body).exists():
        raise DomainError(messages.TEXT_DUPLICATE, 409)
    comment = ArticleComment.objects.create(user=user, article=article, parent=parent, body=body, status=initial_status())
    if comment.status == ModerationStatus.PENDING:
        publish_event("pending_comments", f"دیدگاه جدید برای «{article.title}»")
    return comment


def add_staff_reply(user: User, comment: ArticleComment, body: str) -> ArticleComment:
    """The store's reply: published at once, always attached to the top-level comment."""
    top = comment.parent or comment
    return ArticleComment.objects.create(
        user=user, article=comment.article, parent=top, body=body, is_staff=True, status=ModerationStatus.APPROVED,
    )
