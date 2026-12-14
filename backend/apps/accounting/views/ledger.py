from datetime import date

from django.db.models import QuerySet
from rest_framework import mixins, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import BasePermission
from rest_framework.request import Request
from rest_framework.response import Response

from apps.accounting import messages
from apps.accounting.codenames import ACCOUNTING_MANAGE, ACCOUNTING_VIEW
from apps.accounting.models import Account, FiscalYear, JournalEntry
from apps.accounting.selectors.balances import trial_balance
from apps.accounting.serializers.account import AccountSerializer
from apps.accounting.serializers.journal import (
    FiscalYearCreateSerializer, FiscalYearSerializer, JournalEntrySerializer, LockSerializer, ManualEntrySerializer, ReverseSerializer,
)
from apps.accounting.services.account import create_account, delete_account, update_account
from apps.accounting.services.closing import close_fiscal_year
from apps.accounting.services.fiscal_year import create_fiscal_year, set_lock_date
from apps.accounting.services.journal import LineInput, post_entry, reverse_entry
from apps.common.responses import success_response
from apps.rbac.permissions import has_permission


class ReadWritePermission:
    """View permission for safe methods, manage permission for the rest."""

    def get_permissions(self) -> list[BasePermission]:
        codename = ACCOUNTING_VIEW if self.request.method in ("GET", "HEAD", "OPTIONS") else ACCOUNTING_MANAGE
        return [has_permission(codename)()]


class AccountViewSet(ReadWritePermission, viewsets.ModelViewSet):
    """Admin: chart of accounts."""

    queryset = Account.objects.select_related("parent")
    serializer_class = AccountSerializer
    search_fields = ("code", "name")
    filterset_fields = ("kind", "is_postable", "is_active", "parent")
    pagination_class = None

    def perform_create(self, serializer: AccountSerializer) -> None:
        serializer.instance = create_account(dict(serializer.validated_data))

    def perform_update(self, serializer: AccountSerializer) -> None:
        serializer.instance = update_account(serializer.instance, dict(serializer.validated_data))

    def perform_destroy(self, instance: Account) -> None:
        delete_account(instance)


class FiscalYearViewSet(ReadWritePermission, mixins.ListModelMixin, mixins.RetrieveModelMixin, viewsets.GenericViewSet):
    """Admin: fiscal years, creation and the lock date."""

    queryset = FiscalYear.objects.all()
    serializer_class = FiscalYearSerializer
    pagination_class = None

    def create(self, request: Request) -> Response:
        data = FiscalYearCreateSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        year = create_fiscal_year(data.validated_data["year"])
        return success_response(self.get_serializer(year).data, message=messages.YEAR_CREATED, http_status=201)

    @action(detail=True, methods=["post"])
    def lock(self, request: Request, pk: str | None = None) -> Response:
        data = LockSerializer(data={"locked_until": request.data.get("locked_until") or None})
        data.is_valid(raise_exception=True)
        year = set_lock_date(self.get_object(), data.validated_data["locked_until"])
        return success_response(self.get_serializer(year).data, message=messages.LOCK_SAVED)

    @action(detail=True, methods=["post"])
    def close(self, request: Request, pk: str | None = None) -> Response:
        year = close_fiscal_year(self.get_object(), user=request.user)
        return success_response(self.get_serializer(year).data, message=messages.YEAR_CLOSED)

    @action(detail=True, methods=["get"], url_path="trial-balance")
    def trial_balance(self, request: Request, pk: str | None = None) -> Response:
        year = self.get_object()
        up_to = _parse_date(request.query_params.get("up_to"))
        rows = trial_balance(fiscal_year_id=year.pk, up_to=up_to)
        data = [
            {"code": row.account.code, "name": row.account.name, "debit": row.debit, "credit": row.credit, "balance": row.balance}
            for row in rows
        ]
        return success_response({"rows": data, "total_debit": sum(r.debit for r in rows), "total_credit": sum(r.credit for r in rows)})


def _parse_date(raw: str | None) -> date | None:
    if not raw:
        return None
    try:
        return date.fromisoformat(raw)
    except ValueError as error:
        raise ValidationError({"up_to": [messages.ENTRY_NO_FISCAL_YEAR]}) from error


class JournalEntryViewSet(ReadWritePermission, mixins.ListModelMixin, mixins.RetrieveModelMixin, viewsets.GenericViewSet):
    """Admin: journal entries are created manually or by posting rules, never edited or deleted."""

    serializer_class = JournalEntrySerializer
    search_fields = ("description", "number")
    filterset_fields = ("fiscal_year", "source_type")
    ordering_fields = ("date", "number", "total")

    def get_queryset(self) -> QuerySet[JournalEntry]:
        return JournalEntry.objects.select_related("fiscal_year", "reversed_by").prefetch_related("lines__account")

    def create(self, request: Request) -> Response:
        data = ManualEntrySerializer(data=request.data)
        data.is_valid(raise_exception=True)
        lines = [LineInput(**line) for line in data.validated_data["lines"]]
        entry = post_entry(
            entry_date=data.validated_data["date"], description=data.validated_data["description"], lines=lines, user=request.user,
        )
        return success_response(self.get_serializer(self.get_queryset().get(pk=entry.pk)).data, message=messages.ENTRY_CREATED, http_status=201)

    @action(detail=True, methods=["post"])
    def reverse(self, request: Request, pk: str | None = None) -> Response:
        data = ReverseSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        entry = reverse_entry(self.get_object(), entry_date=data.validated_data["date"], reason=data.validated_data["reason"], user=request.user)
        return success_response(self.get_serializer(self.get_queryset().get(pk=entry.pk)).data, message=messages.ENTRY_REVERSED, http_status=201)
