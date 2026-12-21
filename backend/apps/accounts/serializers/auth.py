from rest_framework import serializers

from apps.accounts.validators.mobile import validate_iranian_mobile
from apps.utils.helper_functions import normalize_digits


class MobileField(serializers.CharField):
    """Mobile number accepting Persian digits, normalized to ASCII."""

    def to_internal_value(self, data):
        value = normalize_digits(super().to_internal_value(data)).strip()
        validate_iranian_mobile(value)
        return value


class OtpRequestSerializer(serializers.Serializer):
    mobile = MobileField()


class OtpVerifySerializer(serializers.Serializer):
    mobile = MobileField()
    code = serializers.CharField(max_length=10)

    def validate_code(self, value: str) -> str:
        return normalize_digits(value).strip()


class AdminLoginSerializer(serializers.Serializer):
    username = serializers.CharField(max_length=150)
    password = serializers.CharField(max_length=128, trim_whitespace=False)


class RefreshTokenSerializer(serializers.Serializer):
    refresh = serializers.CharField(max_length=2048)
