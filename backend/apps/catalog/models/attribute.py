from django.db import models

from apps.common.models import TimeStampedModel


class AttributeKind(models.TextChoices):
    TEXT = "text", "متن"
    NUMBER = "number", "عدد"
    BOOLEAN = "boolean", "بله/خیر"
    CHOICE = "choice", "انتخابی"


class AttributeDefinition(TimeStampedModel):
    """A product attribute (e.g. capacity, color) that can be filtered on."""

    name = models.CharField(max_length=100)
    slug = models.SlugField(max_length=100, unique=True, allow_unicode=True)
    kind = models.CharField(max_length=10, choices=AttributeKind.choices, default=AttributeKind.TEXT)
    unit = models.CharField(max_length=30, blank=True)
    is_filterable = models.BooleanField(default=True)
    sort_order = models.PositiveIntegerField(default=0)
    categories = models.ManyToManyField("catalog.Category", blank=True, related_name="attributes")

    class Meta:
        ordering = ("sort_order", "name")

    def __str__(self) -> str:
        return self.name


class AttributeOption(models.Model):
    """Allowed value for a choice attribute."""

    attribute = models.ForeignKey(AttributeDefinition, on_delete=models.CASCADE, related_name="options")
    value = models.CharField(max_length=100)
    sort_order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ("sort_order", "value")
        constraints = [models.UniqueConstraint(fields=["attribute", "value"], name="uniq_attribute_option")]

    def __str__(self) -> str:
        return self.value
