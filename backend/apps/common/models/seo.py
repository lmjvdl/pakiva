from django.db import models


class SeoModel(models.Model):
    """Abstract SEO fields for indexable entities."""

    meta_title = models.CharField(max_length=70, blank=True)
    meta_description = models.CharField(max_length=170, blank=True)

    class Meta:
        abstract = True
