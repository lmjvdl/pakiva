from rest_framework import serializers

from apps.notifications.models import AdminNotification


class NotificationSerializer(serializers.ModelSerializer):
    is_read = serializers.BooleanField(read_only=True)

    class Meta:
        model = AdminNotification
        fields = ("id", "key", "category", "severity", "title", "message", "url", "created_at", "is_read")


class NotificationIdsSerializer(serializers.Serializer):
    ids = serializers.ListField(child=serializers.IntegerField(), allow_empty=False, max_length=200)


class ReadAllSerializer(serializers.Serializer):
    category = serializers.CharField(required=False, allow_blank=True, default="")
