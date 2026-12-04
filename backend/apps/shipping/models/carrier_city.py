from django.db import models


class CarrierCity(models.Model):
    """A carrier's own id for one of our official cities (carriers do not use the national division codes)."""

    carrier = models.CharField(max_length=30)
    city = models.ForeignKey("geo.City", on_delete=models.CASCADE, related_name="+")
    code = models.BigIntegerField()

    class Meta:
        constraints = [models.UniqueConstraint(fields=["carrier", "city"], name="uniq_carrier_city")]

    def __str__(self) -> str:
        return f"{self.carrier}:{self.code}"
