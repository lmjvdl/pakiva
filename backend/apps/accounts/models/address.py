from django.conf import settings
from django.db import models

from apps.common.models import TimeStampedModel


class Address(TimeStampedModel):
    """A delivery address belonging to a user."""

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="addresses")
    title = models.CharField(max_length=60)
    receiver_name = models.CharField(max_length=100)
    receiver_mobile = models.CharField(max_length=11)
    province = models.ForeignKey("geo.Province", on_delete=models.PROTECT, related_name="+")
    city = models.ForeignKey("geo.City", on_delete=models.PROTECT, related_name="+")
    postal_code = models.CharField(max_length=10)
    address_line = models.TextField()
    latitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    longitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    is_default = models.BooleanField(default=False)

    class Meta:
        ordering = ("-is_default", "-created_at")
        constraints = [
            models.UniqueConstraint(
                fields=["user"], condition=models.Q(is_default=True), name="uniq_default_address_per_user"
            )
        ]
