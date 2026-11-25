from django.db import transaction
from rest_framework import serializers

from apps.catalog.models import AttributeDefinition, AttributeOption


class AttributeOptionSerializer(serializers.ModelSerializer):
    class Meta:
        model = AttributeOption
        fields = ("id", "value", "sort_order")


class AttributeAdminSerializer(serializers.ModelSerializer):
    options = AttributeOptionSerializer(many=True, required=False)

    class Meta:
        model = AttributeDefinition
        fields = ("id", "name", "slug", "kind", "unit", "is_filterable", "sort_order", "categories", "options")

    @transaction.atomic
    def create(self, validated_data):
        options = validated_data.pop("options", [])
        categories = validated_data.pop("categories", [])
        attribute = AttributeDefinition.objects.create(**validated_data)
        attribute.categories.set(categories)
        AttributeOption.objects.bulk_create(AttributeOption(attribute=attribute, **o) for o in options)
        return attribute

    @transaction.atomic
    def update(self, instance, validated_data):
        options = validated_data.pop("options", None)
        categories = validated_data.pop("categories", None)
        for field, value in validated_data.items():
            setattr(instance, field, value)
        instance.save()
        if categories is not None:
            instance.categories.set(categories)
        if options is not None:
            instance.options.all().delete()
            AttributeOption.objects.bulk_create(AttributeOption(attribute=instance, **o) for o in options)
        return instance
