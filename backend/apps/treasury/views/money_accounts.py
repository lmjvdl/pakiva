from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.permissions import BasePermission
from rest_framework.request import Request
from rest_framework.views import APIView
from rest_framework.serializers import BaseSerializer
from rest_framework.response import Response

from apps.accounting.models import Account, JournalLine
from apps.common.responses import success_response
from apps.inventory.codenames import COUNTER_SALE
from apps.rbac.permissions import has_any_permission, has_permission
from apps.treasury import messages
from apps.treasury.codenames import TREASURY_MANAGE, TREASURY_VIEW
from apps.treasury.models import BankAccount, CashBox, PosTerminal
from apps.treasury.selectors.reconciliation import bank_lines, reconciliation_summary
from apps.treasury.serializers.money_accounts import BankAccountSerializer, CashBoxSerializer, PosTerminalSerializer
from apps.treasury.serializers.voucher import ReconcileSerializer
from apps.treasury.services.voucher import BNPL_RECEIVABLE
from apps.treasury.services.money_accounts import create_money_account, delete_money_account, update_money_account
from apps.treasury.services.reconciliation import set_reconciled


class TreasuryPermission:
    """View permission for safe methods, manage permission for the rest."""

    def get_permissions(self) -> list[BasePermission]:
        codename = TREASURY_VIEW if self.request.method in ("GET", "HEAD", "OPTIONS") else TREASURY_MANAGE
        return [has_permission(codename)()]


class MoneyAccountViewSet(TreasuryPermission, viewsets.ModelViewSet):
    """Base CRUD that keeps each cash box / bank account / POS in sync with its own ledger account."""

    pagination_class = None
    search_fields = ("name",)
    filterset_fields = ("is_active",)

    def perform_create(self, serializer: BaseSerializer) -> None:
        serializer.instance = create_money_account(self.queryset.model, dict(serializer.validated_data))

    def perform_update(self, serializer: BaseSerializer) -> None:
        serializer.instance = update_money_account(serializer.instance, dict(serializer.validated_data))

    def perform_destroy(self, instance: CashBox | BankAccount | PosTerminal) -> None:
        delete_money_account(instance)


class CashBoxViewSet(MoneyAccountViewSet):
    queryset = CashBox.objects.select_related("account")
    serializer_class = CashBoxSerializer


class BankAccountViewSet(MoneyAccountViewSet):
    queryset = BankAccount.objects.select_related("account")
    serializer_class = BankAccountSerializer

    @action(detail=True, methods=["get"])
    def lines(self, request: Request, pk: str | None = None) -> Response:
        """Bank ledger lines with their match status and the reconciliation summary."""
        bank = self.get_object()
        flag = {"true": True, "false": False}.get(request.query_params.get("reconciled", ""))
        data = [
            {
                "id": line.pk, "date": line.entry.date, "entry_number": line.entry.number, "description": line.description or line.entry.description,
                "debit": line.debit, "credit": line.credit, "reconciled": hasattr(line, "reconciliation"),
            }
            for line in bank_lines(bank, reconciled=flag)
        ]
        return success_response({"summary": reconciliation_summary(bank), "lines": data})

    @action(detail=True, methods=["post"])
    def reconcile(self, request: Request, pk: str | None = None) -> Response:
        data = ReconcileSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        set_reconciled(self.get_object(), data.validated_data["line_ids"], data.validated_data["reconciled"], request.user)
        return success_response(reconciliation_summary(self.get_object()), message=messages.RECONCILE_SAVED)


class PosTerminalViewSet(MoneyAccountViewSet):
    queryset = PosTerminal.objects.select_related("account", "bank_account")
    serializer_class = PosTerminalSerializer


class MoneyAccountListView(APIView):
    """Every cash box, bank account and POS as one list of `{account, name, kind}` (pick-list for vouchers and the counter)."""

    permission_classes = [has_any_permission(TREASURY_VIEW, COUNTER_SALE)]

    def get(self, request: Request) -> Response:
        data = [
            {"account": item.account_id, "name": item.name, "kind": kind}
            for kind, model in (("cash", CashBox), ("bank", BankAccount), ("pos", PosTerminal))
            for item in model.objects.filter(is_active=True)
        ]
        bnpl = Account.objects.filter(code=BNPL_RECEIVABLE).first()
        if bnpl is not None:
            data.append({"account": bnpl.pk, "name": "اقساط اعتباری (اسنپ‌پی، دیجی‌پی و ...)", "kind": "bnpl"})
        return success_response(data)
