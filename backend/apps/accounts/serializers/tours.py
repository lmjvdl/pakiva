from rest_framework import serializers


class SeenTourSerializer(serializers.Serializer):
    tour = serializers.SlugField(max_length=60)
    version = serializers.IntegerField(min_value=1, max_value=1000, default=1)
