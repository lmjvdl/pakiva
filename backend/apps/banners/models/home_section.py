from django.db import models

from apps.common.models import TimeStampedModel


class HomeSection(TimeStampedModel):
    """Extra homepage product row (shown under best sellers) listing one category's products."""

    category = models.ForeignKey("catalog.Category", on_delete=models.CASCADE, related_name="home_sections")
    title = models.CharField(max_length=100, blank=True, help_text="Defaults to the category name.")
    limit = models.PositiveSmallIntegerField(default=10)
    sort_order = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ("sort_order", "-created_at")

    def __str__(self) -> str:
        return self.title or self.category.name
