from django.db import models

from apps.common.models import TimeStampedModel


class Shipment(TimeStampedModel):
    """A parcel registered at the carrier for one paid order."""

    order = models.OneToOneField("orders.Order", on_delete=models.CASCADE, related_name="shipment")
    provider = models.ForeignKey("shipping.ShippingProvider", on_delete=models.SET_NULL, null=True, related_name="+")
    parcel_no = models.BigIntegerField(unique=True)
    tracking_number = models.CharField(max_length=60, blank=True)
    barcode = models.CharField(max_length=60, blank=True)
    tracking_url = models.URLField(blank=True)
    carrier_cost = models.BigIntegerField(default=0)
    status_name = models.CharField(max_length=60, blank=True)
    status_group = models.PositiveSmallIntegerField(null=True, blank=True, help_text="Postex parent status code.")
    is_finished = models.BooleanField(default=False, db_index=True)

    def __str__(self) -> str:
        return str(self.parcel_no)
