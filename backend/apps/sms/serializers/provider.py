from rest_framework import serializers

from apps.sms.models import SmsLog, SmsProvider, SmsTemplate


class SmsProviderSerializer(serializers.ModelSerializer):
    has_api_key = serializers.SerializerMethodField()
    has_password = serializers.SerializerMethodField()

    class Meta:
        model = SmsProvider
        fields = ("id", "kind", "title", "api_key", "username", "password", "sender", "is_active", "is_default", "has_api_key", "has_password")
        extra_kwargs = {"api_key": {"write_only": True, "required": False}, "password": {"write_only": True, "required": False}}

    def get_has_api_key(self, obj: SmsProvider) -> bool:
        return bool(obj.api_key)

    def get_has_password(self, obj: SmsProvider) -> bool:
        return bool(obj.password)

    def validate(self, attrs):
        if attrs.get("is_default"):
            SmsProvider.objects.filter(is_default=True).exclude(pk=getattr(self.instance, "pk", None)).update(is_default=False)
        return attrs


class SmsTemplateSerializer(serializers.ModelSerializer):
    class Meta:
        model = SmsTemplate
        fields = ("id", "key", "title", "body", "is_active")


class SmsLogSerializer(serializers.ModelSerializer):
    class Meta:
        model = SmsLog
        fields = ("id", "mobile", "text", "provider", "success", "response", "created_at")


class TestSmsSerializer(serializers.Serializer):
    mobile = serializers.RegexField(r"^09\d{9}$")
