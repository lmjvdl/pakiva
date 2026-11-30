from django.db import models


class Province(models.Model):
    """First-level division. `code` is the official national division code (stable across years)."""

    code = models.BigIntegerField(unique=True)
    name = models.CharField(max_length=60)
    slug = models.CharField(max_length=80)
    tel_prefix = models.CharField(max_length=4, blank=True)

    class Meta:
        ordering = ("name",)

    def __str__(self) -> str:
        return self.name


class County(models.Model):
    """Second-level division (شهرستان); some carriers address parcels by county."""

    code = models.BigIntegerField(unique=True)
    name = models.CharField(max_length=60)
    province = models.ForeignKey(Province, on_delete=models.PROTECT, related_name="counties")

    class Meta:
        ordering = ("name",)

    def __str__(self) -> str:
        return self.name


class City(models.Model):
    """A real city (not an urban sub-zone) as listed in the official divisions file."""

    code = models.BigIntegerField(unique=True)
    name = models.CharField(max_length=80)
    slug = models.CharField(max_length=100)
    province = models.ForeignKey(Province, on_delete=models.PROTECT, related_name="cities")
    county = models.ForeignKey(County, on_delete=models.PROTECT, related_name="cities")

    class Meta:
        ordering = ("name",)
        indexes = [models.Index(fields=["province", "name"], name="city_province_name_idx")]

    def __str__(self) -> str:
        return self.name
