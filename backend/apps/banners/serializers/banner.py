from rest_framework import serializers

from apps.banners.models import Banner


class BannerPublicSerializer(serializers.ModelSerializer):
    class Meta:
        model = Banner
        fields = ("id", "title", "subtitle", "image", "href", "tone")

    def validate_href(self, value: str) -> str:
        if not (value.startswith("/") and not value.startswith("//")) and not value.startswith(("https://", "http://")):
            raise serializers.ValidationError("آدرس باید با / یا http(s):// شروع شود.")
        return value


class BannerAdminSerializer(BannerPublicSerializer):
    class Meta(BannerPublicSerializer.Meta):
        fields = (*BannerPublicSerializer.Meta.fields, "sort_order", "is_active", "starts_at", "ends_at")
