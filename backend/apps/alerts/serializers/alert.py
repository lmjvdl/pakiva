from rest_framework import serializers

from apps.alerts.models import AlertKind, ProductAlert


class AlertWriteSerializer(serializers.Serializer):
    product_id = serializers.IntegerField(min_value=1)
    kind = serializers.ChoiceField(choices=AlertKind.choices)


class AlertSerializer(serializers.ModelSerializer):
    product_id = serializers.IntegerField(read_only=True)
    is_pending = serializers.SerializerMethodField()

    class Meta:
        model = ProductAlert
        fields = ("id", "product_id", "kind", "is_pending", "created_at")

    def get_is_pending(self, obj: ProductAlert) -> bool:
        return obj.notified_at is None
