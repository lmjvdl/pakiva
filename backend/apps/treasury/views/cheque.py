from datetime import date

from django.db.models import Count, QuerySet, Sum
from rest_framework import mixins, viewsets
from rest_framework.decorators import action
from rest_framework.request import Request
from rest_framework.response import Response

from apps.common.exceptions import DomainError
from apps.common.responses import success_response
from apps.treasury import messages
from apps.treasury.models import Cheque
from apps.treasury.serializers.cheque import ChequeActionSerializer, ChequeCreateSerializer, ChequeSerializer
from apps.treasury.services import cheque as service
from apps.treasury.views.money_accounts import TreasuryPermission


class ChequeViewSet(TreasuryPermission, mixins.ListModelMixin, mixins.RetrieveModelMixin, viewsets.GenericViewSet):
    """Admin: cheques and promissory notes (received and issued) with their status workflow."""

    serializer_class = ChequeSerializer
    search_fields = ("number", "sayad_id", "party__name", "holder_name")
    filterset_fields = ("direction", "status", "kind", "party")
    ordering_fields = ("due_date", "amount", "created_at")

    def get_queryset(self) -> QuerySet[Cheque]:
        queryset = Cheque.objects.select_related("party", "endorsed_to", "bank_account").prefetch_related("events__entry")
        due_to = self.request.query_params.get("due_to")
        if due_to:
            try:
                queryset = queryset.filter(due_date__lte=date.fromisoformat(due_to))
            except ValueError as error:
                raise DomainError(messages.CHEQUE_DATE_INVALID) from error
        return queryset

    def _respond(self, cheque: Cheque, message: str, http_status: int = 200) -> Response:
        return success_response(self.get_serializer(self.get_queryset().get(pk=cheque.pk)).data, message=message, http_status=http_status)

    def _action_data(self, request: Request) -> dict:
        data = ChequeActionSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        return data.validated_data

    def create(self, request: Request) -> Response:
        data = ChequeCreateSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        v = data.validated_data
        common = dict(party=v["party"], amount=v["amount"], entry_date=v["date"], due_date=v["due_date"], number=v["number"], kind=v["kind"], sayad_id=v["sayad_id"], description=v["description"], user=request.user)
        if v["direction"] == "received":
            cheque = service.receive_cheque(**common, bank_name=v["bank_name"], holder_name=v["holder_name"], counter_account=v["counter_account"])
        else:
            cheque = service.issue_cheque(**common, bank=v["bank_account"])
        return self._respond(cheque, messages.CHEQUE_CREATED, 201)

    @action(detail=False, methods=["get"])
    def summary(self, request: Request) -> Response:
        """Count and total amount per direction and status."""
        rows = Cheque.objects.values("direction", "status").annotate(count=Count("id"), total=Sum("amount")).order_by("direction", "status")
        return success_response(list(rows))

    @action(detail=True, methods=["post"])
    def deposit(self, request: Request, pk: str | None = None) -> Response:
        v = self._action_data(request)
        if v["bank_account"] is None:
            raise DomainError(messages.CHEQUE_BANK_REQUIRED)
        return self._respond(service.deposit(self.get_object(), bank=v["bank_account"], entry_date=v["date"], user=request.user), messages.CHEQUE_UPDATED)

    @action(detail=True, methods=["post"])
    def clear(self, request: Request, pk: str | None = None) -> Response:
        return self._respond(service.clear(self.get_object(), entry_date=self._action_data(request)["date"], user=request.user), messages.CHEQUE_UPDATED)

    @action(detail=True, methods=["post"])
    def bounce(self, request: Request, pk: str | None = None) -> Response:
        v = self._action_data(request)
        return self._respond(service.bounce(self.get_object(), entry_date=v["date"], note=v["note"], user=request.user), messages.CHEQUE_UPDATED)

    @action(detail=True, methods=["post"], url_path="take-back")
    def take_back(self, request: Request, pk: str | None = None) -> Response:
        return self._respond(service.take_back(self.get_object(), entry_date=self._action_data(request)["date"], user=request.user), messages.CHEQUE_UPDATED)

    @action(detail=True, methods=["post"])
    def endorse(self, request: Request, pk: str | None = None) -> Response:
        v = self._action_data(request)
        if v["party"] is None:
            raise DomainError(messages.CHEQUE_ENDORSE_PARTY_REQUIRED)
        return self._respond(service.endorse(self.get_object(), to=v["party"], entry_date=v["date"], user=request.user), messages.CHEQUE_UPDATED)

    @action(detail=True, methods=["post"], url_path="return")
    def return_to_customer(self, request: Request, pk: str | None = None) -> Response:
        return self._respond(service.return_to_customer(self.get_object(), entry_date=self._action_data(request)["date"], user=request.user), messages.CHEQUE_UPDATED)

    @action(detail=True, methods=["post"])
    def pay(self, request: Request, pk: str | None = None) -> Response:
        return self._respond(service.pay_issued(self.get_object(), entry_date=self._action_data(request)["date"], user=request.user), messages.CHEQUE_UPDATED)

    @action(detail=True, methods=["post"])
    def cancel(self, request: Request, pk: str | None = None) -> Response:
        return self._respond(service.cancel_issued(self.get_object(), entry_date=self._action_data(request)["date"], user=request.user), messages.CHEQUE_UPDATED)
