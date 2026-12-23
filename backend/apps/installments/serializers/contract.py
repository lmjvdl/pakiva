from rest_framework import serializers

from apps.accounting.models import Account, Party
from apps.installments.models import Guarantor, Installment, InstallmentContract, InstallmentPlan


class PlanSerializer(serializers.ModelSerializer):
    class Meta:
        model = InstallmentPlan
        fields = (
            "id", "name", "method", "monthly_percent", "min_months", "max_months", "min_down_percent", "rounding_unit", "grace_days",
            "late_monthly_percent", "late_cap_percent", "early_discount_percent", "is_active",
        )


class InstallmentSerializer(serializers.ModelSerializer):
    remaining = serializers.SerializerMethodField()
    status_label = serializers.CharField(source="get_status_display", read_only=True)
    contract_number = serializers.CharField(source="contract.number", read_only=True)
    party_name = serializers.CharField(source="contract.party.name", read_only=True)

    class Meta:
        model = Installment
        fields = (
            "id", "contract", "contract_number", "party_name", "number", "due_date", "amount", "principal_part", "profit_part",
            "paid_amount", "remaining", "status", "status_label", "paid_at", "cheque",
        )
        read_only_fields = fields

    def get_remaining(self, obj: Installment) -> int:
        return obj.amount - obj.paid_amount


class GuarantorSerializer(serializers.ModelSerializer):
    class Meta:
        model = Guarantor
        fields = ("name", "mobile", "national_id", "address", "note")


class ContractSerializer(serializers.ModelSerializer):
    party_name = serializers.CharField(source="party.name", read_only=True)
    plan_name = serializers.CharField(source="plan.name", read_only=True)
    status_label = serializers.CharField(source="get_status_display", read_only=True)
    paid_total = serializers.SerializerMethodField()
    items = serializers.SerializerMethodField()
    installments = InstallmentSerializer(many=True, read_only=True)
    guarantors = GuarantorSerializer(many=True, read_only=True)

    class Meta:
        model = InstallmentContract
        fields = (
            "id", "number", "party", "party_name", "plan", "plan_name", "status", "status_label", "contract_date", "first_due_date", "months",
            "cash_price", "down_payment", "principal", "profit_total", "total_payable", "paid_total", "late_fees_charged", "note",
            "items", "installments", "guarantors",
        )
        read_only_fields = fields

    def get_paid_total(self, obj: InstallmentContract) -> int:
        return sum(i.paid_amount for i in obj.installments.all())

    def get_items(self, obj: InstallmentContract) -> list[dict[str, object]]:
        return [{"product": i.sale.product_id, "name": i.sale.product.title, "variant_label": i.sale.variant_label, "quantity": i.sale.quantity, "unit_price": i.sale.unit_price} for i in obj.items.all()]


class ItemSerializer(serializers.Serializer):
    product = serializers.IntegerField()
    variant = serializers.IntegerField(required=False, allow_null=True, default=None)
    quantity = serializers.IntegerField(min_value=1)
    unit_price = serializers.IntegerField(min_value=1)
    serial = serializers.CharField(required=False, allow_blank=True, default="")


class ContractCreateSerializer(serializers.Serializer):
    party = serializers.PrimaryKeyRelatedField(queryset=Party.objects.all())
    plan = serializers.PrimaryKeyRelatedField(queryset=InstallmentPlan.objects.all())
    items = ItemSerializer(many=True, allow_empty=False)
    months = serializers.IntegerField(min_value=1)
    down_payment = serializers.IntegerField(min_value=0)
    down_payment_account = serializers.PrimaryKeyRelatedField(queryset=Account.objects.all(), required=False, allow_null=True, default=None)
    contract_date = serializers.DateField()
    first_due_date = serializers.DateField()
    guarantors = GuarantorSerializer(many=True, required=False, default=list)
    note = serializers.CharField(required=False, allow_blank=True, default="", max_length=300)


class CollectSerializer(serializers.Serializer):
    amount = serializers.IntegerField(min_value=1)
    date = serializers.DateField()
    account = serializers.PrimaryKeyRelatedField(queryset=Account.objects.all())
    late_fee_amount = serializers.IntegerField(min_value=0, required=False, default=0)
    reference = serializers.CharField(required=False, allow_blank=True, default="", max_length=100)


class SettleEarlySerializer(serializers.Serializer):
    date = serializers.DateField()
    account = serializers.PrimaryKeyRelatedField(queryset=Account.objects.all())
    reference = serializers.CharField(required=False, allow_blank=True, default="", max_length=100)


class LinkChequeSerializer(serializers.Serializer):
    cheque = serializers.IntegerField()
