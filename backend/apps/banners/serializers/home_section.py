from rest_framework import serializers

from apps.banners.models import HomeSection

MAX_LIMIT = 24


class HomeSectionAdminSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source="category.name", read_only=True)

    class Meta:
        model = HomeSection
        fields = ("id", "category", "category_name", "title", "limit", "sort_order", "is_active")

    def validate_limit(self, value: int) -> int:
        if not 1 <= value <= MAX_LIMIT:
            raise serializers.ValidationError(f"تعداد محصولات باید بین ۱ تا {MAX_LIMIT} باشد.")
        return value
