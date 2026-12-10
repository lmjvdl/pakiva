from rest_framework import serializers

from apps.marketing.models import DiscountCode, SmsCampaign


class ConsentSerializer(serializers.Serializer):
    is_subscribed = serializers.BooleanField()


class UnsubscribeSerializer(serializers.Serializer):
    token = serializers.CharField(max_length=200)


class DiscountCheckSerializer(serializers.Serializer):
    code = serializers.CharField(max_length=30)
    items_total = serializers.IntegerField(min_value=0)


class DiscountCodeSerializer(serializers.ModelSerializer):
    class Meta:
        model = DiscountCode
        fields = (
            "id", "code", "title", "kind", "value", "max_discount", "min_order_amount", "usage_limit", "used_count",
            "per_user_limit", "starts_at", "expires_at", "is_active",
        )
        read_only_fields = ("used_count",)

    def validate_code(self, value: str) -> str:
        return value.strip().upper()

    def validate(self, attrs: dict) -> dict:
        kind, value = attrs.get("kind", getattr(self.instance, "kind", None)), attrs.get("value", getattr(self.instance, "value", 0))
        if kind == "percent" and not 1 <= value <= 100:
            raise serializers.ValidationError({"value": "درصد تخفیف باید بین ۱ تا ۱۰۰ باشد."})
        return attrs


class SmsCampaignSerializer(serializers.ModelSerializer):
    discount_code_title = serializers.CharField(source="discount_code.code", read_only=True, default="")

    class Meta:
        model = SmsCampaign
        fields = (
            "id", "title", "body", "audience", "discount_code", "discount_code_title", "status", "recipients_count", "sent_at", "created_at",
        )
        read_only_fields = ("status", "recipients_count", "sent_at")
