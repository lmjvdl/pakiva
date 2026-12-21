from rest_framework import serializers

from apps.treasury.models import BankAccount, CashBox, PosTerminal
from apps.treasury.selectors.balances import account_balance


class _MoneyAccountSerializer(serializers.ModelSerializer):
    balance = serializers.SerializerMethodField()
    account_code = serializers.CharField(source="account.code", read_only=True)

    def get_balance(self, obj: CashBox | BankAccount | PosTerminal) -> int:
        return account_balance(obj.account)


class CashBoxSerializer(_MoneyAccountSerializer):
    class Meta:
        model = CashBox
        fields = ("id", "name", "is_active", "account", "account_code", "balance")
        read_only_fields = ("id", "account")


class BankAccountSerializer(_MoneyAccountSerializer):
    class Meta:
        model = BankAccount
        fields = ("id", "name", "bank_name", "account_number", "iban", "holder_name", "card_number", "print_on_documents", "is_active", "account", "account_code", "balance")
        read_only_fields = ("id", "account")


class PosTerminalSerializer(_MoneyAccountSerializer):
    bank_account_name = serializers.CharField(source="bank_account.name", read_only=True)

    class Meta:
        model = PosTerminal
        fields = ("id", "name", "bank_account", "bank_account_name", "fee_percent", "is_active", "account", "account_code", "balance")
        read_only_fields = ("id", "account")
