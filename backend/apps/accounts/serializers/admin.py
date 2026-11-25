from django.db.models import Count, Sum
from rest_framework import serializers

from apps.accounts.models import User


class AdminUserSerializer(serializers.ModelSerializer):
    orders_count = serializers.IntegerField(read_only=True)

    class Meta:
        model = User
        fields = ("id", "username", "mobile", "first_name", "last_name", "email", "is_active", "is_superuser", "date_joined", "last_login", "orders_count")
        read_only_fields = ("username", "mobile", "is_superuser", "date_joined", "last_login", "orders_count")
