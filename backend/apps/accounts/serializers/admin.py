from rest_framework import serializers

from apps.accounts.models import User
from apps.accounts.serializers.profile import AddressSerializer
from apps.accounts.services.admin import MAX_RECENT_ORDERS
from apps.orders.models import Order


class AdminUserSerializer(serializers.ModelSerializer):
    orders_count = serializers.IntegerField(read_only=True)
    total_spent = serializers.IntegerField(read_only=True)
    last_order_at = serializers.DateTimeField(read_only=True)

    class Meta:
        model = User
        fields = (
            "id", "username", "mobile", "first_name", "last_name", "email", "is_active", "is_superuser",
            "date_joined", "last_login", "orders_count", "total_spent", "last_order_at",
        )
        read_only_fields = ("username", "mobile", "is_superuser", "date_joined", "last_login")


class UserOrderSerializer(serializers.ModelSerializer):
    status_label = serializers.CharField(source="get_status_display", read_only=True)

    class Meta:
        model = Order
        fields = ("id", "number", "status", "status_label", "total", "created_at")


class AdminUserDetailSerializer(AdminUserSerializer):
    addresses = AddressSerializer(many=True, read_only=True)
    recent_orders = serializers.SerializerMethodField()
    average_order = serializers.SerializerMethodField()

    class Meta(AdminUserSerializer.Meta):
        fields = (*AdminUserSerializer.Meta.fields, "addresses", "recent_orders", "average_order")

    def get_recent_orders(self, obj: User) -> list[dict]:
        return UserOrderSerializer(obj.orders.order_by("-created_at")[:MAX_RECENT_ORDERS], many=True).data

    def get_average_order(self, obj: User) -> int:
        count = getattr(obj, "orders_count", 0) or 0
        return (getattr(obj, "total_spent", 0) or 0) // count if count else 0
