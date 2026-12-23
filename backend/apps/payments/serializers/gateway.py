from rest_framework import serializers

from apps.payments.models import Payment, PaymentGateway


class PaymentGatewaySerializer(serializers.ModelSerializer):
    has_merchant_id = serializers.SerializerMethodField()

    class Meta:
        model = PaymentGateway
        fields = ("id", "kind", "title", "merchant_id", "sandbox", "is_active", "is_default", "icon", "fee_percent", "description", "details", "fee_note", "installment_months", "installment_down_percent", "test_mobiles", "has_merchant_id")
        extra_kwargs = {"merchant_id": {"write_only": True, "required": False}}

    def get_has_merchant_id(self, obj: PaymentGateway) -> bool:
        return bool(obj.merchant_id)

    def validate(self, attrs):
        if attrs.get("is_default"):
            PaymentGateway.objects.filter(is_default=True).exclude(pk=getattr(self.instance, "pk", None)).update(is_default=False)
        return attrs


class SelectableGatewaySerializer(serializers.ModelSerializer):
    class Meta:
        model = PaymentGateway
        fields = ("id", "kind", "title", "is_default", "icon", "fee_percent", "description", "details", "fee_note")


class PaymentSerializer(serializers.ModelSerializer):
    order_number = serializers.CharField(source="order.number", read_only=True)
    gateway_title = serializers.CharField(source="gateway.title", read_only=True)

    class Meta:
        model = Payment
        fields = ("id", "order_number", "gateway_title", "amount", "status", "authority", "ref_id", "card_pan", "paid_at", "created_at")
