from django.urls import path

from apps.geo.views.locations import ProvinceCityListView, ProvinceListView

urlpatterns = [
    path("provinces/", ProvinceListView.as_view(), name="geo-provinces"),
    path("provinces/<int:province_id>/cities/", ProvinceCityListView.as_view(), name="geo-province-cities"),
]
