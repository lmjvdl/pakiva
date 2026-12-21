from rest_framework import serializers

from apps.accounting.models import Account, FiscalYear, Party, JournalEntry, JournalLine


class FiscalYearSerializer(serializers.ModelSerializer):
    class Meta:
        model = FiscalYear
        fields = ("id", "year", "start_date", "end_date", "locked_until", "is_closed", "last_number")
        read_only_fields = fields


class JournalLineSerializer(serializers.ModelSerializer):
    account_code = serializers.CharField(source="account.code", read_only=True)
    account_name = serializers.CharField(source="account.name", read_only=True)
    party_name = serializers.CharField(source="party.name", read_only=True, default=None)

    class Meta:
        model = JournalLine
        fields = ("id", "account", "account_code", "account_name", "debit", "credit", "description", "party", "party_name")
        read_only_fields = ("id", "party_name")


class JournalEntrySerializer(serializers.ModelSerializer):
    lines = JournalLineSerializer(many=True, read_only=True)
    year = serializers.IntegerField(source="fiscal_year.year", read_only=True)
    is_reversed = serializers.SerializerMethodField()

    class Meta:
        model = JournalEntry
        fields = ("id", "year", "number", "date", "description", "total", "source_type", "source_id", "action", "reversal_of", "is_reversed", "lines")
        read_only_fields = fields

    def get_is_reversed(self, obj: JournalEntry) -> bool:
        return hasattr(obj, "reversed_by")


class LineInputSerializer(serializers.Serializer):
    account = serializers.PrimaryKeyRelatedField(queryset=Account.objects.all())
    debit = serializers.IntegerField(min_value=0, default=0)
    credit = serializers.IntegerField(min_value=0, default=0)
    description = serializers.CharField(max_length=300, allow_blank=True, default="")
    party = serializers.PrimaryKeyRelatedField(queryset=Party.objects.all(), allow_null=True, required=False, default=None)


class ManualEntrySerializer(serializers.Serializer):
    date = serializers.DateField()
    description = serializers.CharField(max_length=300)
    lines = LineInputSerializer(many=True)


class ReverseSerializer(serializers.Serializer):
    date = serializers.DateField()
    reason = serializers.CharField(max_length=200)


class FiscalYearCreateSerializer(serializers.Serializer):
    year = serializers.IntegerField(min_value=1300, max_value=1600)


class LockSerializer(serializers.Serializer):
    locked_until = serializers.DateField(allow_null=True)
