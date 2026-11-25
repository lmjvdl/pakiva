import math
from typing import Any

from django.conf import settings
from django.core.files.uploadedfile import UploadedFile
from django.utils import timezone

from apps.articles.models import Article, ArticleStatus
from apps.articles.services.jsx_parser import JsxError, extract_text, parse_article_source
from apps.common import messages
from apps.common.exceptions import DomainError

WORDS_PER_MINUTE = 180


def read_source_file(file: UploadedFile) -> str:
    """Decode an uploaded .jsx/.tsx/.txt file with size and encoding checks."""
    name = (file.name or "").lower()
    if not name.endswith((".jsx", ".tsx", ".js", ".txt")):
        raise DomainError(messages.ARTICLE_BAD_FILE)
    if file.size > settings.ARTICLE_SOURCE_MAX_KB * 1024:
        raise DomainError(messages.ARTICLE_TOO_LARGE)
    try:
        return file.read().decode("utf-8-sig")
    except UnicodeDecodeError:
        raise DomainError(messages.ARTICLE_BAD_FILE) from None


def compile_source(source: str) -> list[dict[str, Any]]:
    """Validate and convert JSX source to the stored JSON tree."""
    if len(source.encode("utf-8")) > settings.ARTICLE_SOURCE_MAX_KB * 1024:
        raise DomainError(messages.ARTICLE_TOO_LARGE)
    try:
        return parse_article_source(source, max_nodes=settings.ARTICLE_MAX_NODES, max_depth=settings.ARTICLE_MAX_DEPTH)
    except JsxError as error:
        raise DomainError(error.message) from None


def reading_minutes(tree: list[dict[str, Any]]) -> int:
    words = len(extract_text(tree).split())
    return max(1, math.ceil(words / WORDS_PER_MINUTE))


def apply_source(article: Article, source: str) -> None:
    """Compile source into the article's tree and derived fields."""
    tree = compile_source(source)
    article.source, article.content, article.reading_minutes = source, tree, reading_minutes(tree)
    if not article.excerpt:
        article.excerpt = extract_text(tree)[:290]


def set_status(article: Article, status: str) -> Article:
    article.status = status
    if status == ArticleStatus.PUBLISHED and article.published_at is None:
        article.published_at = timezone.now()
    article.save()
    return article
