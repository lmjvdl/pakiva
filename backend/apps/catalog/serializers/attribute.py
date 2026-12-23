from django.db import transaction
from django.db.models import ProtectedError
from rest_framework import serializers

from apps.catalog.models import AttributeDefinition, AttributeOption
from apps.common import messages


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
            self._sync_options(instance, options)
        return instance

    @staticmethod
    def _sync_options(attribute: AttributeDefinition, rows: list[dict]) -> None:
        """Match options by value so products keep theirs; one that a product still uses cannot be removed."""
        try:
            attribute.options.exclude(value__in=[row["value"] for row in rows]).delete()
        except ProtectedError as error:
            raise serializers.ValidationError({"options": messages.ATTRIBUTE_OPTION_IN_USE}) from error
        for row in rows:
            AttributeOption.objects.update_or_create(attribute=attribute, value=row["value"], defaults={"sort_order": row.get("sort_order", 0)})
