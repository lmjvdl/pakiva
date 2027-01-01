from django.conf import settings
from django.db import models


class SeenTour(models.Model):
    """A guided tour of the panel that was already shown to a staff member, on whatever device."""

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="seen_tours")
    tour = models.SlugField(max_length=60)
    version = models.PositiveSmallIntegerField(default=1)
    seen_at = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = [models.UniqueConstraint(fields=("user", "tour"), name="uniq_seen_tour")]
