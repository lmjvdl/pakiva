from rest_framework.generics import ListAPIView
from rest_framework.permissions import AllowAny
from rest_framework.request import Request

from apps.geo.selectors.locations import all_provinces, province_cities
from apps.geo.serializers.location import CitySerializer, ProvinceSerializer


class ProvinceListView(ListAPIView):
    """Public: every province."""

    permission_classes = [AllowAny]
    serializer_class = ProvinceSerializer
    pagination_class = None
    filter_backends: list = []

    def get_queryset(self):
        return all_provinces()


class ProvinceCityListView(ListAPIView):
    """Public: cities of one province."""

    permission_classes = [AllowAny]
    serializer_class = CitySerializer
    pagination_class = None
    filter_backends: list = []

    def get_queryset(self):
        return province_cities(self.kwargs["province_id"])
