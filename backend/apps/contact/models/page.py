from django.db import models

from apps.common.models import TimeStampedModel


class ContactPage(TimeStampedModel):
    """Singleton: texts of the public contact page."""

    title = models.CharField(max_length=120, default="ارتباط با ما")
    intro = models.TextField(blank=True)
    address = models.TextField(blank=True)
    postal_code = models.CharField(max_length=10, blank=True)
    working_hours = models.CharField(max_length=200, blank=True)
    map_url = models.URLField(max_length=500, blank=True, help_text="Link to the location on a map app (opened in a new tab).")
    latitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    longitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)

    @classmethod
    def load(cls) -> "ContactPage":
        return cls.objects.first() or cls.objects.create()
