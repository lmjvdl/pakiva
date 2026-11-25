from rest_framework import serializers

from apps.catalog.models import Category


class CategoryAdminSerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = (
            "id", "name", "slug", "parent", "icon", "image", "description", "depth", "path",
            "is_active", "sort_order", "meta_title", "meta_description",
        )
        read_only_fields = ("depth", "path")

    def validate_parent(self, parent: Category | None) -> Category | None:
        instance = self.instance
        if instance and parent and (parent.pk == instance.pk or parent.path.startswith(instance.path)):
            raise serializers.ValidationError("یک دسته‌بندی نمی‌تواند زیرمجموعه‌ی خودش باشد.")
        return parent
