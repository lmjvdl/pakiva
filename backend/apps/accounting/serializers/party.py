from django.db.models import Sum
from rest_framework import serializers

from apps.accounting.models import Party


class PartySerializer(serializers.ModelSerializer):
    balance = serializers.SerializerMethodField()

    class Meta:
        model = Party
        fields = ("id", "name", "kind", "mobile", "national_id", "note", "is_active", "balance")
        read_only_fields = ("id", "balance")

    def get_balance(self, obj: Party) -> int:
        totals = obj.lines.aggregate(debit=Sum("debit"), credit=Sum("credit"))
        return (totals["debit"] or 0) - (totals["credit"] or 0)
