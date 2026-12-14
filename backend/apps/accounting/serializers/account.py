from rest_framework import serializers

from apps.accounting import messages
from apps.accounting.models import Account


class AccountSerializer(serializers.ModelSerializer):
    parent_name = serializers.CharField(source="parent.name", read_only=True, default=None)
    title = serializers.SerializerMethodField()

    class Meta:
        model = Account
        fields = ("id", "code", "name", "title", "parent", "parent_name", "kind", "nature", "is_postable", "is_active", "is_system")
        read_only_fields = ("id", "is_system", "is_postable")
        extra_kwargs = {"code": {"validators": []}}

    def get_title(self, obj: Account) -> str:
        return f"{obj.code} — {obj.name}"

    def validate_code(self, value: str) -> str:
        taken = Account.objects.filter(code=value)
        if self.instance:
            taken = taken.exclude(pk=self.instance.pk)
        if taken.exists():
            raise serializers.ValidationError(messages.ACCOUNT_CODE_TAKEN)
        return value
