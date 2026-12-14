from django.db import models


class SlugKind(models.TextChoices):
    PRODUCT = "product", "محصول"
    CATEGORY = "category", "دسته‌بندی"
    BRAND = "brand", "برند"
    ARTICLE = "article", "مقاله"


class SlugHistory(models.Model):
    """A slug a public page used to have. `object_id` is null once the page was deleted (the URL is gone)."""

    kind = models.CharField(max_length=10, choices=SlugKind.choices)
    old_slug = models.CharField(max_length=220)
    object_id = models.PositiveBigIntegerField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [models.UniqueConstraint(fields=["kind", "old_slug"], name="seo_unique_kind_old_slug")]

    def __str__(self) -> str:
        return f"{self.kind}:{self.old_slug} -> {self.object_id}"
