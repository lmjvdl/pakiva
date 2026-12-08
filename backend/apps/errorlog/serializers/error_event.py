from rest_framework import serializers

from apps.errorlog.models import ErrorEvent


class ErrorEventSerializer(serializers.ModelSerializer):
    source_label = serializers.CharField(source="get_source_display", read_only=True)
    operation_label = serializers.CharField(source="get_operation_display", read_only=True)
    reason_label = serializers.CharField(source="get_reason_display", read_only=True)

    class Meta:
        model = ErrorEvent
        fields = (
            "id", "created_at", "source", "source_label", "operation", "operation_label", "reason", "reason_label", "method_title",
            "http_status", "detail", "user", "user_mobile", "order_number", "context", "fallback_used", "is_resolved",
        )
        read_only_fields = tuple(f for f in fields if f != "is_resolved")
