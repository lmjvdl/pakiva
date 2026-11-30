from django.db import models

from apps.common.fields import WebPImageField
from apps.common.models import SeoModel, TimeStampedModel


class Brand(SeoModel, TimeStampedModel):
    """A product brand shown in the brand slider and used as a product foreign key."""

    name = models.CharField(max_length=100, unique=True)
    english_name = models.CharField(max_length=100, blank=True)
    slug = models.SlugField(max_length=120, unique=True, allow_unicode=True)
    icon = WebPImageField(upload_to="brands/", blank=True)
    description = models.TextField(blank=True)
    is_active = models.BooleanField(default=True, db_index=True)
    sort_order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ("sort_order", "name")

    def __str__(self) -> str:
        return self.name
