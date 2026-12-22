from rest_framework import serializers

from apps.shipping.models import ShippingOrigin, ShippingProvider, ShippingProviderKind

POSTEX_REQUIRED_FIELDS = ("courier_code", "service_type", "box_type_id")
REQUIRED_FOR_POSTEX = "برای پستکس این فیلد الزامی است."


class ShippingProviderSerializer(serializers.ModelSerializer):
    class Meta:
        model = ShippingProvider
        fields = (
            "id", "kind", "title", "is_active", "is_default", "base_cost", "per_kg_cost", "free_over",
            "endpoint", "token", "username", "password", "fallback_cost",
            "courier_code", "service_type", "collection_type", "box_type_id", "origin_city_code", "pay_on_delivery", "is_tipax", "description", "tracking_url_template",
        )
        extra_kwargs = {"token": {"write_only": True, "required": False}, "password": {"write_only": True, "required": False}}

    def validate(self, attrs):
        if self._value(attrs, "kind") == ShippingProviderKind.POSTEX:
            errors = {
                field: REQUIRED_FOR_POSTEX for field in POSTEX_REQUIRED_FIELDS if not self._value(attrs, field)
            }
            if errors:
                raise serializers.ValidationError(errors)
        if attrs.get("is_default"):
            ShippingProvider.objects.filter(is_default=True).exclude(pk=getattr(self.instance, "pk", None)).update(is_default=False)
        return attrs

    def _value(self, attrs: dict, field: str):
        """Incoming value, falling back to the stored one on partial updates."""
        return attrs.get(field, getattr(self.instance, field, None))


class ShippingOriginSerializer(serializers.ModelSerializer):
    class Meta:
        model = ShippingOrigin
        fields = ("province", "city", "postal_code", "address_line", "sender_name", "sender_mobile")

    def validate(self, attrs: dict) -> dict:
        province, city = attrs.get("province"), attrs.get("city")
        if city and (not province or city.province_id != province.pk):
            raise serializers.ValidationError({"city": "شهر انتخاب‌شده متعلق به این استان نیست."})
        return attrs
