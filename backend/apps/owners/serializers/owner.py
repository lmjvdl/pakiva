from rest_framework import serializers

from apps.accounts.validators.mobile import validate_iranian_mobile
from apps.owners.models import Owner


class OwnerSerializer(serializers.ModelSerializer):
    mobile = serializers.CharField(required=False, allow_blank=True, validators=[validate_iranian_mobile])

    class Meta:
        model = Owner
        fields = ("id", "name", "mobile", "note", "is_active")


class OwnerNameSerializer(serializers.ModelSerializer):
    """What the product form needs to pick an owner, without the owner's contact details."""

    class Meta:
        model = Owner
        fields = ("id", "name")
