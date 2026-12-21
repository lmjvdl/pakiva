from django.conf import settings
from rest_framework import serializers

from apps.marketplace.models import FeedFormat, FeedLog, Marketplace, PushLog


class MarketplaceSerializer(serializers.ModelSerializer):
    token = serializers.CharField(read_only=True)
    has_push_secret = serializers.SerializerMethodField()
    has_shop_api_token = serializers.SerializerMethodField()
    feed_urls = serializers.SerializerMethodField()
    last_feed_at = serializers.SerializerMethodField()

    class Meta:
        model = Marketplace
        fields = (
            "id", "name", "slug", "kind", "is_active", "token", "default_format", "price_unit", "price_markup_percent",
            "include_out_of_stock", "min_stock", "categories", "utm_source", "utm_medium", "push_url", "push_secret",
            "has_push_secret", "publishing_enabled", "products_visible", "order_tracking_enabled", "shop_api_token", "has_shop_api_token", "feed_urls", "last_feed_at",
        )
        extra_kwargs = {"push_secret": {"write_only": True, "required": False}, "shop_api_token": {"write_only": True, "required": False}}

    def validate_price_markup_percent(self, value: int) -> int:
        if not -50 <= value <= 200:
            raise serializers.ValidationError("درصد تعدیل قیمت باید بین ۵۰- و ۲۰۰ باشد.")
        return value

    def get_has_push_secret(self, obj: Marketplace) -> bool:
        return bool(obj.push_secret)

    def get_has_shop_api_token(self, obj: Marketplace) -> bool:
        return bool(obj.shop_api_token)

    def get_feed_urls(self, obj: Marketplace) -> dict[str, str]:
        base = f"{settings.BACKEND_PUBLIC_URL.rstrip('/')}/api/marketplace/feed/{obj.slug}/"
        return {fmt: f"{base}?format={fmt}&token={obj.token}" for fmt, _ in FeedFormat.choices}

    def get_last_feed_at(self, obj: Marketplace):
        log = obj.feed_logs.first()
        return log.created_at if log else None


class FeedLogSerializer(serializers.ModelSerializer):
    marketplace_name = serializers.CharField(source="marketplace.name", read_only=True)

    class Meta:
        model = FeedLog
        fields = ("id", "marketplace_name", "created_at", "format", "page", "items", "duration_ms", "ip", "user_agent")


class PushLogSerializer(serializers.ModelSerializer):
    marketplace_name = serializers.CharField(source="marketplace.name", read_only=True)

    class Meta:
        model = PushLog
        fields = ("id", "marketplace_name", "product_id", "created_at", "success", "status_code", "response")
