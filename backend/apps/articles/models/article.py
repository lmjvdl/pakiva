from django.conf import settings
from django.db import models

from apps.common.fields import WebPImageField
from apps.common.models import SeoModel, TimeStampedModel


class ArticleStatus(models.TextChoices):
    DRAFT = "draft", "پیش‌نویس"
    PUBLISHED = "published", "منتشرشده"


class Article(SeoModel, TimeStampedModel):
    """SEO article. `source` is the admin's restricted JSX; `content` is its validated JSON tree."""

    title = models.CharField(max_length=200)
    slug = models.SlugField(max_length=220, unique=True, allow_unicode=True)
    excerpt = models.CharField(max_length=300, blank=True)
    cover = WebPImageField(upload_to="articles/", blank=True)
    cover_alt = models.CharField(max_length=200, blank=True)
    source = models.TextField()
    content = models.JSONField(default=list)
    tags = models.JSONField(default=list, blank=True)
    status = models.CharField(max_length=10, choices=ArticleStatus.choices, default=ArticleStatus.DRAFT, db_index=True)
    published_at = models.DateTimeField(null=True, blank=True, db_index=True)
    reading_minutes = models.PositiveSmallIntegerField(default=1)
    author = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, on_delete=models.SET_NULL, related_name="articles")
    related_products = models.ManyToManyField("catalog.Product", blank=True, related_name="articles")

    class Meta:
        ordering = ("-published_at", "-created_at")
        verbose_name = "مقاله"
        verbose_name_plural = "مقالات"

    def __str__(self) -> str:
        return self.title
