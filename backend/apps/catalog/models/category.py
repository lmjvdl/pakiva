from django.db import models

from apps.common.fields import WebPImageField
from apps.common.models import SeoModel, TimeStampedModel


class Category(SeoModel, TimeStampedModel):
    """Unlimited-depth category tree using a parent link plus a materialized path."""

    name = models.CharField(max_length=100)
    slug = models.SlugField(max_length=120, unique=True, allow_unicode=True)
    parent = models.ForeignKey("self", null=True, blank=True, on_delete=models.CASCADE, related_name="children")
    icon = WebPImageField(upload_to="categories/icons/", blank=True)
    image = WebPImageField(upload_to="categories/images/", blank=True)
    description = models.TextField(blank=True)
    path = models.CharField(max_length=500, db_index=True, editable=False, default="")
    depth = models.PositiveSmallIntegerField(default=0, editable=False)
    is_active = models.BooleanField(default=True, db_index=True)
    sort_order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ("sort_order", "name")
        verbose_name_plural = "categories"

    def __str__(self) -> str:
        return self.name
