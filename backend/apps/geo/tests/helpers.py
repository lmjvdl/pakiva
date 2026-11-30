from apps.geo.models import City


def tehran_city() -> City:
    """A real city from the loaded official divisions."""
    return City.objects.select_related("province").get(name="تهران", province__name="تهران")
