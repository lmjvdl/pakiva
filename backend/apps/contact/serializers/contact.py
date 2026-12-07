from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import serializers

from apps.contact.models import ContactChannel, ContactPage
from apps.contact.services.links import build_href, normalize_value


class ContactChannelAdminSerializer(serializers.ModelSerializer):
    href = serializers.SerializerMethodField()

    class Meta:
        model = ContactChannel
        fields = ("id", "kind", "label", "description", "value", "href", "sort_order", "is_active")

    def get_href(self, obj: ContactChannel) -> str:
        return build_href(obj.kind, obj.value)

    def validate(self, attrs: dict) -> dict:
        kind = attrs.get("kind") or getattr(self.instance, "kind", "")
        value = attrs.get("value") or getattr(self.instance, "value", "")
        try:
            attrs["value"] = normalize_value(kind, value)
        except DjangoValidationError as error:
            raise serializers.ValidationError({"value": error.messages}) from error
        return attrs


class ContactChannelPublicSerializer(ContactChannelAdminSerializer):
    class Meta(ContactChannelAdminSerializer.Meta):
        fields = ("id", "kind", "label", "description", "value", "href")


class ContactPageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ContactPage
        fields = ("title", "intro", "address", "postal_code", "working_hours", "map_url", "latitude", "longitude")
