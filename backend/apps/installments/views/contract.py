from datetime import date

from django.db.models import QuerySet
from rest_framework import mixins, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import BasePermission
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.exceptions import DomainError
from apps.common.responses import success_response
from apps.installments import messages
from apps.installments.codenames import INSTALLMENTS_MANAGE, INSTALLMENTS_VIEW
from apps.installments.models import Installment, InstallmentContract, InstallmentPlan, InstallmentStatus
from apps.installments.serializers.contract import (
    CollectSerializer, ContractCreateSerializer, ContractSerializer, InstallmentSerializer, LinkChequeSerializer, PlanSerializer, SettleEarlySerializer,
)
from apps.installments.services import collect as collecting
from apps.installments.services.contract import ItemInput, create_contract
from apps.installments.selectors.portfolio import portfolio
from apps.rbac.permissions import has_permission


class InstallmentsPermission:
    """View permission for safe methods, manage permission for the rest."""

    def get_permissions(self) -> list[BasePermission]:
        codename = INSTALLMENTS_VIEW if self.request.method in ("GET", "HEAD", "OPTIONS") else INSTALLMENTS_MANAGE
        return [has_permission(codename)()]


def _as_of(request: Request) -> date:
    raw = request.query_params.get("date")
    try:
        return date.fromisoformat(raw) if raw else date.today()
    except ValueError as error:
        raise DomainError(messages.DATE_INVALID) from error


class PlanViewSet(InstallmentsPermission, viewsets.ModelViewSet):
    """Admin: installment plans (profit method, limits and late-fee terms)."""

    serializer_class = PlanSerializer
    queryset = InstallmentPlan.objects.all()
    search_fields = ("name",)
    filterset_fields = ("is_active",)


class ContractViewSet(InstallmentsPermission, mixins.ListModelMixin, mixins.RetrieveModelMixin, viewsets.GenericViewSet):
    """Admin: installment contracts and their collection actions."""

    serializer_class = ContractSerializer
    search_fields = ("number", "party__name", "party__mobile")
    filterset_fields = ("status", "party", "plan")
    ordering_fields = ("contract_date", "total_payable", "created_at")

    def get_queryset(self) -> QuerySet[InstallmentContract]:
        return InstallmentContract.objects.select_related("party", "plan").prefetch_related("installments", "guarantors", "items__sale__product")

    def _respond(self, contract: InstallmentContract, message: str, http_status: int = 200) -> Response:
        return success_response(self.get_serializer(self.get_queryset().get(pk=contract.pk)).data, message=message, http_status=http_status)

    def create(self, request: Request) -> Response:
        data = ContractCreateSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        v = data.validated_data
        items = [ItemInput(product_id=i["product"], variant_id=i["variant"], quantity=i["quantity"], unit_price=i["unit_price"], serial=i["serial"]) for i in v["items"]]
        contract = create_contract(
            party=v["party"], plan=v["plan"], items=items, months=v["months"], down_payment=v["down_payment"], down_payment_account=v["down_payment_account"],
            contract_date=v["contract_date"], first_due_date=v["first_due_date"], guarantors=v["guarantors"], note=v["note"], user=request.user,
        )
        return self._respond(contract, messages.CONTRACT_CREATED, 201)

    @action(detail=True, methods=["get"], url_path="late-fee")
    def late_fee(self, request: Request, pk: str | None = None) -> Response:
        """Late fee that may be charged if the customer pays on the given date."""
        return success_response({"late_fee": collecting.assessable_late_fee(self.get_object(), _as_of(request))})

    @action(detail=True, methods=["get"], url_path="settlement-quote")
    def settlement_quote(self, request: Request, pk: str | None = None) -> Response:
        return success_response(collecting.early_settlement_quote(self.get_object()))

    @action(detail=True, methods=["post"])
    def collect(self, request: Request, pk: str | None = None) -> Response:
        data = CollectSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        v = data.validated_data
        contract = collecting.collect(
            self.get_object(), amount=v["amount"], entry_date=v["date"], account=v["account"], late_fee_amount=v["late_fee_amount"], reference=v["reference"], user=request.user,
        )
        return self._respond(contract, messages.PAYMENT_RECORDED)

    @action(detail=True, methods=["post"], url_path="settle-early")
    def settle_early(self, request: Request, pk: str | None = None) -> Response:
        data = SettleEarlySerializer(data=request.data)
        data.is_valid(raise_exception=True)
        v = data.validated_data
        contract = collecting.settle_early(self.get_object(), entry_date=v["date"], account=v["account"], reference=v["reference"], user=request.user)
        return self._respond(contract, messages.EARLY_SETTLED)


class InstallmentViewSet(InstallmentsPermission, mixins.ListModelMixin, viewsets.GenericViewSet):
    """Admin: all installments, filterable to overdue ones, plus cheque linking."""

    serializer_class = InstallmentSerializer
    search_fields = ("contract__number", "contract__party__name")
    filterset_fields = ("status", "contract")
    ordering_fields = ("due_date", "amount")

    def get_queryset(self) -> QuerySet[Installment]:
        queryset = Installment.objects.select_related("contract__party")
        if self.request.query_params.get("overdue") == "1":
            queryset = queryset.filter(due_date__lt=date.today()).exclude(status=InstallmentStatus.PAID).filter(contract__status="active")
        return queryset

    @action(detail=True, methods=["post"], url_path="link-cheque")
    def link_cheque(self, request: Request, pk: str | None = None) -> Response:
        data = LinkChequeSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        installment = collecting.link_cheque(self.get_object(), data.validated_data["cheque"])
        return success_response(self.get_serializer(installment).data, message=messages.CHEQUE_LINKED)


class PortfolioView(InstallmentsPermission, APIView):
    """Admin: outstanding installments by days overdue (receivable aging)."""

    def get(self, request: Request) -> Response:
        return success_response(portfolio(_as_of(request)))
