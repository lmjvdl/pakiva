from rest_framework import serializers

from apps.brands.models import Brand


class BrandPublicSerializer(serializers.ModelSerializer):
    class Meta:
        model = Brand
        fields = ("id", "name", "english_name", "slug", "icon", "description", "meta_title", "meta_description")


class BrandAdminSerializer(serializers.ModelSerializer):
    class Meta:
        model = Brand
        fields = (*BrandPublicSerializer.Meta.fields, "is_active", "sort_order")
