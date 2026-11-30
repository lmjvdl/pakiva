from django.db.models import QuerySet

from apps.geo.models import City, Province


def all_provinces() -> QuerySet[Province]:
    return Province.objects.all()


def province_cities(province_id: int) -> QuerySet[City]:
    return City.objects.filter(province_id=province_id)
