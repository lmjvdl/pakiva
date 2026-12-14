from rest_framework import serializers

from apps.accounting.models import Account, Party
from apps.treasury.models import BankAccount, PosTerminal, Voucher, VoucherKind


class VoucherSerializer(serializers.ModelSerializer):
    account_name = serializers.CharField(source="account.name", read_only=True)
    counter_account_name = serializers.CharField(source="counter_account.name", read_only=True)
    party_name = serializers.CharField(source="party.name", read_only=True, default=None)
    kind_label = serializers.CharField(source="get_kind_display", read_only=True)
    entry_number = serializers.IntegerField(source="entry.number", read_only=True)
    is_reversed = serializers.SerializerMethodField()

    class Meta:
        model = Voucher
        fields = (
            "id", "kind", "kind_label", "date", "amount", "fee", "account", "account_name", "counter_account", "counter_account_name",
            "party", "party_name", "reference", "description", "entry_number", "is_reversed",
        )
        read_only_fields = fields

    def get_is_reversed(self, obj: Voucher) -> bool:
        return obj.reversal_entry_id is not None


class VoucherCreateSerializer(serializers.Serializer):
    kind = serializers.ChoiceField(choices=[VoucherKind.RECEIPT, VoucherKind.PAYMENT, VoucherKind.TRANSFER])
    date = serializers.DateField()
    amount = serializers.IntegerField(min_value=1)
    account = serializers.PrimaryKeyRelatedField(queryset=Account.objects.all())
    counter_account = serializers.PrimaryKeyRelatedField(queryset=Account.objects.all(), allow_null=True, required=False, default=None)
    party = serializers.PrimaryKeyRelatedField(queryset=Party.objects.all(), allow_null=True, required=False, default=None)
    reference = serializers.CharField(max_length=60, allow_blank=True, default="")
    description = serializers.CharField(max_length=300, allow_blank=True, default="")


class PosSettleSerializer(serializers.Serializer):
    terminal = serializers.PrimaryKeyRelatedField(queryset=PosTerminal.objects.all())
    date = serializers.DateField()
    amount = serializers.IntegerField(min_value=1)
    fee = serializers.IntegerField(min_value=0, allow_null=True, required=False, default=None)
    reference = serializers.CharField(max_length=60, allow_blank=True, default="")


class GatewaySettleSerializer(serializers.Serializer):
    source = serializers.ChoiceField(choices=["gateway", "bnpl"], default="gateway")
    bank_account = serializers.PrimaryKeyRelatedField(queryset=BankAccount.objects.all())
    date = serializers.DateField()
    amount = serializers.IntegerField(min_value=1)
    fee = serializers.IntegerField(min_value=0, default=0)
    reference = serializers.CharField(max_length=60, allow_blank=True, default="")


class ReverseSerializer(serializers.Serializer):
    date = serializers.DateField()
    reason = serializers.CharField(max_length=200)


class ReconcileSerializer(serializers.Serializer):
    line_ids = serializers.ListField(child=serializers.IntegerField(), allow_empty=False)
    reconciled = serializers.BooleanField()
