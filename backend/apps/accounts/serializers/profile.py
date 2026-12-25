from rest_framework import serializers

from apps.accounts.models import Address, User
from apps.accounts.validators.mobile import validate_iranian_mobile
from apps.accounts.validators.postal_code import validate_postal_code
from apps.rbac.selectors.permission_selectors import user_codenames


class ProfileSerializer(serializers.ModelSerializer):
    """`permissions` holds the panel codenames of a staff member (empty for customers; a superuser may do everything)."""

    permissions = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ("id", "mobile", "first_name", "last_name", "email", "is_superuser", "permissions")
        read_only_fields = ("id", "mobile", "is_superuser")

    def get_permissions(self, obj: User) -> list[str]:
        return [] if obj.is_superuser else sorted(user_codenames(obj))


class AddressSerializer(serializers.ModelSerializer):
    receiver_mobile = serializers.CharField(validators=[validate_iranian_mobile])
    postal_code = serializers.CharField(validators=[validate_postal_code])
    province_name = serializers.CharField(source="province.name", read_only=True)
    city_name = serializers.CharField(source="city.name", read_only=True)
    is_locked = serializers.SerializerMethodField()

    class Meta:
        model = Address
        fields = (
            "id", "title", "receiver_name", "receiver_mobile", "province", "province_name", "city", "city_name",
            "postal_code", "address_line", "latitude", "longitude", "is_default", "is_locked",
        )

    def get_is_locked(self, obj: Address) -> bool:
        return bool(getattr(obj, "has_active_order", False))

    def validate(self, attrs: dict) -> dict:
        province = attrs.get("province", getattr(self.instance, "province", None))
        city = attrs.get("city", getattr(self.instance, "city", None))
        if province and city and city.province_id != province.pk:
            raise serializers.ValidationError({"city": "شهر انتخاب‌شده متعلق به این استان نیست."})
        return attrs
