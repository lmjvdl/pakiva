from rest_framework import serializers

from apps.auditlog.models import AdminAction


class AdminActionSerializer(serializers.ModelSerializer):
    class Meta:
        model = AdminAction
        fields = ("id", "created_at", "user", "user_label", "method", "path", "status_code", "ip", "user_agent")
        read_only_fields = fields
