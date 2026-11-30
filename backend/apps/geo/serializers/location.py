from rest_framework import serializers

from apps.geo.models import City, Province


class ProvinceSerializer(serializers.ModelSerializer):
    class Meta:
        model = Province
        fields = ("id", "code", "name", "slug")


class CitySerializer(serializers.ModelSerializer):
    class Meta:
        model = City
        fields = ("id", "code", "name", "slug")
