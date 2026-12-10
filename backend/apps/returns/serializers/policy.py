from rest_framework import serializers

from apps.returns.models import ReturnPolicy, ReturnReason


class ReturnReasonSerializer(serializers.ModelSerializer):
    """Reason as the customer sees it (no fault: that is a staff-side classification)."""

    class Meta:
        model = ReturnReason
        fields = ("id", "title", "requires_photo")


class ReturnReasonAdminSerializer(serializers.ModelSerializer):
    class Meta:
        model = ReturnReason
        fields = ("id", "title", "fault", "requires_photo", "is_active", "sort_order")


class ReturnPolicySerializer(serializers.ModelSerializer):
    class Meta:
        model = ReturnPolicy
        fields = ("is_enabled", "window_days", "refund_shipping_on_store_fault", "terms", "instructions")
