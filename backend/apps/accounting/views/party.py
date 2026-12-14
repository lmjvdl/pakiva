from datetime import date

from django.db.models import ProtectedError, QuerySet
from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.request import Request
from rest_framework.response import Response

from apps.accounting import messages
from apps.accounting.models import Party
from apps.accounting.selectors.statement import party_statement
from apps.accounting.serializers.party import PartySerializer
from apps.accounting.views.ledger import ReadWritePermission
from apps.common.exceptions import DomainError
from apps.common.responses import success_response


def _day(raw: str | None) -> date | None:
    return date.fromisoformat(raw) if raw else None


class PartyViewSet(ReadWritePermission, viewsets.ModelViewSet):
    """Admin: detail accounts (customers, suppliers, others) and their statements."""

    serializer_class = PartySerializer
    search_fields = ("name", "mobile", "national_id")
    filterset_fields = ("kind", "is_active")

    def get_queryset(self) -> QuerySet[Party]:
        return Party.objects.all()

    def perform_destroy(self, instance: Party) -> None:
        try:
            instance.delete()
        except ProtectedError as error:
            raise DomainError(messages.PARTY_HAS_ENTRIES) from error

    @action(detail=True, methods=["get"])
    def statement(self, request: Request, pk: str | None = None) -> Response:
        try:
            rows = party_statement(self.get_object(), date_from=_day(request.query_params.get("from")), date_to=_day(request.query_params.get("to")))
        except ValueError as error:
            raise DomainError(messages.DATE_INVALID) from error
        data = [
            {
                "date": row.line.entry.date, "entry_number": row.line.entry.number, "description": row.line.entry.description,
                "account": row.line.account.name, "debit": row.line.debit, "credit": row.line.credit, "balance": row.balance,
            }
            for row in rows
        ]
        return success_response(data)
