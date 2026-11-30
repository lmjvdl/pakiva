from rest_framework import serializers

from apps.shipping.models import ShippingOrigin, ShippingProvider


class ShippingProviderSerializer(serializers.ModelSerializer):
    class Meta:
        model = ShippingProvider
        fields = (
            "id", "kind", "title", "is_active", "is_default", "base_cost", "per_kg_cost", "free_over",
            "endpoint", "token", "username", "password", "fallback_cost",
        )
        extra_kwargs = {"token": {"write_only": True, "required": False}, "password": {"write_only": True, "required": False}}

    def validate(self, attrs):
        if attrs.get("is_default"):
            ShippingProvider.objects.filter(is_default=True).exclude(pk=getattr(self.instance, "pk", None)).update(is_default=False)
        return attrs


class ShippingOriginSerializer(serializers.ModelSerializer):
    class Meta:
        model = ShippingOrigin
        fields = ("province", "city", "postal_code")

    def validate(self, attrs: dict) -> dict:
        province, city = attrs.get("province"), attrs.get("city")
        if city and (not province or city.province_id != province.pk):
            raise serializers.ValidationError({"city": "شهر انتخاب‌شده متعلق به این استان نیست."})
        return attrs
