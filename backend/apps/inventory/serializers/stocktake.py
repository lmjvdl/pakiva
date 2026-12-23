from typing import Any

from rest_framework import serializers

from apps.brands.models import Brand
from apps.catalog.models import Category
from apps.inventory.models import Stocktake, StocktakeLine


class StocktakeLineSerializer(serializers.ModelSerializer):
    difference = serializers.SerializerMethodField()

    class Meta:
        model = StocktakeLine
        fields = ("id", "product", "variant", "product_title", "sku", "option_name", "color_name", "variant_label", "expected", "counted", "difference")

    def get_difference(self, obj: StocktakeLine) -> int | None:
        return None if obj.counted is None else obj.counted - obj.expected


class StocktakeSerializer(serializers.ModelSerializer):
    status_label = serializers.CharField(source="get_status_display", read_only=True)
    lines_total = serializers.IntegerField(read_only=True)
    lines_counted = serializers.IntegerField(read_only=True)
    lines_different = serializers.IntegerField(read_only=True)
    created_by_name = serializers.SerializerMethodField()

    class Meta:
        model = Stocktake
        fields = (
            "id", "number", "title", "note", "status", "status_label", "lines_total", "lines_counted", "lines_different",
            "created_by_name", "created_at", "applied_at",
        )

    def get_created_by_name(self, obj: Stocktake) -> str:
        user = obj.created_by
        return (user.get_full_name() or user.mobile or user.username) if user else "—"


class StocktakeDetailSerializer(StocktakeSerializer):
    lines = StocktakeLineSerializer(many=True, read_only=True)

    class Meta(StocktakeSerializer.Meta):
        fields = (*StocktakeSerializer.Meta.fields, "lines")


class StocktakeEditSerializer(serializers.ModelSerializer):
    """Only the descriptive fields can change; the counted lines and the status have their own actions."""

    class Meta:
        model = Stocktake
        fields = ("title", "note")


class StocktakeCreateSerializer(serializers.Serializer):
    title = serializers.CharField(required=False, allow_blank=True, max_length=150)
    note = serializers.CharField(required=False, allow_blank=True, max_length=300)
    category = serializers.PrimaryKeyRelatedField(queryset=Category.objects.all(), required=False, allow_null=True)
    brand = serializers.PrimaryKeyRelatedField(queryset=Brand.objects.all(), required=False, allow_null=True)


class CountRowSerializer(serializers.Serializer):
    line = serializers.IntegerField()
    counted = serializers.IntegerField(min_value=0, max_value=10_000_000, allow_null=True)


class CountsInputSerializer(serializers.Serializer):
    counts = CountRowSerializer(many=True, allow_empty=False)

    def validate_counts(self, rows: list[dict[str, Any]]) -> list[dict[str, Any]]:
        if len({row["line"] for row in rows}) != len(rows):
            raise serializers.ValidationError("هر ردیف را فقط یک‌بار بفرستید.")
        return rows
