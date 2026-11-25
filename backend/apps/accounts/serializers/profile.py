from rest_framework import serializers

from apps.accounts.models import Address, User
from apps.accounts.validators.mobile import validate_iranian_mobile
from apps.accounts.validators.postal_code import validate_postal_code


class ProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ("id", "mobile", "first_name", "last_name", "email", "is_superuser")
        read_only_fields = ("id", "mobile", "is_superuser")


class AddressSerializer(serializers.ModelSerializer):
    receiver_mobile = serializers.CharField(validators=[validate_iranian_mobile])
    postal_code = serializers.CharField(validators=[validate_postal_code])

    class Meta:
        model = Address
        fields = (
            "id", "title", "receiver_name", "receiver_mobile", "province", "city",
            "postal_code", "address_line", "latitude", "longitude", "is_default",
        )
