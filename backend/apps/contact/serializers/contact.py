from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import serializers

from apps.contact.models import ChannelGroup, ChannelType, ContactChannel, ContactPage
from apps.contact.services.links import build_href, normalize_value
from apps.contact.validators.logo import validate_logo


class ChannelGroupSerializer(serializers.ModelSerializer):
    class Meta:
        model = ChannelGroup
        fields = ("id", "title", "description", "sort_order", "is_active")


class ChannelTypeSerializer(serializers.ModelSerializer):
    group_title = serializers.CharField(source="group.title", read_only=True)
    logo = serializers.FileField(required=False, validators=[validate_logo])

    class Meta:
        model = ChannelType
        fields = (
            "id", "key", "name", "group", "group_title", "logo", "value_type", "link_template",
            "action", "action_label", "sort_order", "is_active",
        )

    def validate(self, attrs: dict) -> dict:
        if self.instance is None and "logo" not in attrs:
            raise serializers.ValidationError({"logo": "لوگو را بارگذاری کنید."})
        return attrs


class ContactChannelAdminSerializer(serializers.ModelSerializer):
    type_name = serializers.CharField(source="type.name", read_only=True)
    type_logo = serializers.FileField(source="type.logo", read_only=True)
    href = serializers.SerializerMethodField()

    class Meta:
        model = ContactChannel
        fields = ("id", "type", "type_name", "type_logo", "label", "description", "value", "href", "sort_order", "is_active")

    def get_href(self, obj: ContactChannel) -> str:
        return build_href(obj.type, obj.value)

    def validate(self, attrs: dict) -> dict:
        channel_type = attrs.get("type") or getattr(self.instance, "type", None)
        value = attrs.get("value") or getattr(self.instance, "value", "")
        try:
            attrs["value"] = normalize_value(channel_type, value)
        except DjangoValidationError as error:
            raise serializers.ValidationError({"value": error.messages}) from error
        return attrs


class ContactChannelPublicSerializer(serializers.ModelSerializer):
    """Everything the storefront needs to draw one channel, flattened from its type."""

    name = serializers.CharField(source="type.name")
    group = serializers.IntegerField(source="type.group_id")
    logo = serializers.FileField(source="type.logo")
    action = serializers.CharField(source="type.action")
    action_label = serializers.CharField(source="type.action_label")
    href = serializers.SerializerMethodField()

    class Meta:
        model = ContactChannel
        fields = ("id", "name", "group", "logo", "action", "action_label", "label", "description", "value", "href")

    def get_href(self, obj: ContactChannel) -> str:
        return build_href(obj.type, obj.value)


class ContactPageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ContactPage
        fields = ("title", "intro", "address", "postal_code", "working_hours", "map_url", "latitude", "longitude")
