from rest_framework import serializers

from apps.accounting.models import PostingFailure, TaxSettings


class PostingFailureSerializer(serializers.ModelSerializer):
    class Meta:
        model = PostingFailure
        fields = ("id", "source_type", "source_id", "action", "error", "attempts", "created_at", "resolved_at")
        read_only_fields = fields


class TaxSettingsSerializer(serializers.ModelSerializer):
    class Meta:
        model = TaxSettings
        fields = ("vat_enabled", "vat_percent")
