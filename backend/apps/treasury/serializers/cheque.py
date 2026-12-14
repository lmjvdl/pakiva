from rest_framework import serializers

from apps.accounting.models import Account, Party
from apps.treasury.models import BankAccount, Cheque, ChequeEvent, ChequeKind


class ChequeEventSerializer(serializers.ModelSerializer):
    to_label = serializers.CharField(source="get_to_status_display", read_only=True)
    entry_number = serializers.IntegerField(source="entry.number", read_only=True)

    class Meta:
        model = ChequeEvent
        fields = ("id", "from_status", "to_status", "to_label", "date", "note", "entry_number")
        read_only_fields = fields


class ChequeSerializer(serializers.ModelSerializer):
    party_name = serializers.CharField(source="party.name", read_only=True)
    endorsed_to_name = serializers.CharField(source="endorsed_to.name", read_only=True, default=None)
    bank_account_name = serializers.CharField(source="bank_account.name", read_only=True, default=None)
    status_label = serializers.CharField(source="get_status_display", read_only=True)
    direction_label = serializers.CharField(source="get_direction_display", read_only=True)
    kind_label = serializers.CharField(source="get_kind_display", read_only=True)
    events = ChequeEventSerializer(many=True, read_only=True)

    class Meta:
        model = Cheque
        fields = (
            "id", "direction", "direction_label", "kind", "kind_label", "status", "status_label", "number", "sayad_id", "bank_name", "holder_name",
            "party", "party_name", "amount", "issue_date", "due_date", "bank_account", "bank_account_name", "endorsed_to", "endorsed_to_name", "description", "events",
        )
        read_only_fields = fields


class ChequeCreateSerializer(serializers.Serializer):
    direction = serializers.ChoiceField(choices=["received", "issued"])
    kind = serializers.ChoiceField(choices=ChequeKind.values, default=ChequeKind.CHEQUE)
    party = serializers.PrimaryKeyRelatedField(queryset=Party.objects.all())
    amount = serializers.IntegerField(min_value=1)
    date = serializers.DateField()
    due_date = serializers.DateField()
    number = serializers.CharField(max_length=30)
    sayad_id = serializers.RegexField(r"^\d{16}$", allow_blank=True, default="", error_messages={"invalid": "شناسه صیاد باید ۱۶ رقم باشد."})
    bank_name = serializers.CharField(max_length=80, allow_blank=True, default="")
    holder_name = serializers.CharField(max_length=150, allow_blank=True, default="")
    bank_account = serializers.PrimaryKeyRelatedField(queryset=BankAccount.objects.all(), allow_null=True, required=False, default=None)
    counter_account = serializers.PrimaryKeyRelatedField(queryset=Account.objects.all(), allow_null=True, required=False, default=None)
    description = serializers.CharField(max_length=300, allow_blank=True, default="")

    def validate(self, attrs: dict) -> dict:
        if attrs["direction"] == "issued" and attrs["bank_account"] is None:
            raise serializers.ValidationError({"bank_account": "حساب بانکی صادرکننده چک را انتخاب کنید."})
        if attrs["due_date"] < attrs["date"]:
            raise serializers.ValidationError({"due_date": "سررسید نمی‌تواند قبل از تاریخ ثبت باشد."})
        return attrs


class ChequeActionSerializer(serializers.Serializer):
    date = serializers.DateField()
    bank_account = serializers.PrimaryKeyRelatedField(queryset=BankAccount.objects.all(), required=False, allow_null=True, default=None)
    party = serializers.PrimaryKeyRelatedField(queryset=Party.objects.all(), required=False, allow_null=True, default=None)
    note = serializers.CharField(max_length=300, allow_blank=True, default="")
