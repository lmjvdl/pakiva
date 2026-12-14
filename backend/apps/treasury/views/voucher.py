from django.db.models import QuerySet
from rest_framework import mixins, viewsets
from rest_framework.decorators import action
from rest_framework.request import Request
from rest_framework.response import Response

from apps.common.responses import success_response
from apps.treasury import messages
from apps.treasury.models import Voucher
from apps.treasury.serializers.voucher import GatewaySettleSerializer, PosSettleSerializer, ReverseSerializer, VoucherCreateSerializer, VoucherSerializer
from apps.treasury.services.voucher import BNPL_RECEIVABLE, GATEWAY_CLEARING, create_voucher, reverse_voucher, settle_gateway, settle_pos
from apps.treasury.views.money_accounts import TreasuryPermission


class VoucherViewSet(TreasuryPermission, mixins.ListModelMixin, mixins.RetrieveModelMixin, viewsets.GenericViewSet):
    """Admin: receipts, payments, transfers and POS settlements. Vouchers are reversed, never edited."""

    serializer_class = VoucherSerializer
    search_fields = ("description", "reference", "party__name")
    filterset_fields = ("kind", "party", "account")
    ordering_fields = ("date", "amount")

    def get_queryset(self) -> QuerySet[Voucher]:
        return Voucher.objects.select_related("account", "counter_account", "party", "entry")

    def _respond(self, voucher: Voucher, message: str) -> Response:
        return success_response(self.get_serializer(self.get_queryset().get(pk=voucher.pk)).data, message=message, http_status=201)

    def create(self, request: Request) -> Response:
        data = VoucherCreateSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        values = data.validated_data
        voucher = create_voucher(
            kind=values["kind"], entry_date=values["date"], amount=values["amount"], account=values["account"],
            counter_account=values["counter_account"], party=values["party"], reference=values["reference"],
            description=values["description"], user=request.user,
        )
        return self._respond(voucher, messages.VOUCHER_CREATED)

    @action(detail=False, methods=["post"], url_path="settle-pos")
    def settle_pos(self, request: Request) -> Response:
        data = PosSettleSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        values = data.validated_data
        voucher = settle_pos(
            terminal=values["terminal"], gross=values["amount"], entry_date=values["date"], fee=values["fee"], reference=values["reference"], user=request.user,
        )
        return self._respond(voucher, messages.POS_SETTLED)

    @action(detail=False, methods=["post"], url_path="settle-gateway")
    def settle_gateway(self, request: Request) -> Response:
        data = GatewaySettleSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        values = data.validated_data
        voucher = settle_gateway(
            bank=values["bank_account"], gross=values["amount"], fee=values["fee"], entry_date=values["date"], reference=values["reference"], user=request.user,
            clearing_code=BNPL_RECEIVABLE if values["source"] == "bnpl" else GATEWAY_CLEARING,
        )
        return self._respond(voucher, messages.GATEWAY_SETTLED)

    @action(detail=True, methods=["post"])
    def reverse(self, request: Request, pk: str | None = None) -> Response:
        data = ReverseSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        voucher = reverse_voucher(self.get_object(), entry_date=data.validated_data["date"], reason=data.validated_data["reason"], user=request.user)
        return self._respond(voucher, messages.VOUCHER_REVERSED)
