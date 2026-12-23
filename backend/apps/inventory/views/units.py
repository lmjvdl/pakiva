from django.db.models import QuerySet
from rest_framework import mixins, viewsets
from rest_framework.decorators import action
from rest_framework.request import Request
from rest_framework.response import Response

from apps.common.exceptions import DomainError
from apps.common.responses import success_response
from apps.inventory import messages
from apps.inventory.codenames import INVENTORY_MANAGE, INVENTORY_VIEW
from apps.inventory.models import StockUnit
from apps.inventory.serializers.units import AssignSerializer, StockUnitSerializer, TradeInSerializer, UnitNoteSerializer
from apps.inventory.services import units as service
from apps.rbac.mixins import PermissionByActionMixin
from apps.rbac.permissions import has_permission


class StockUnitViewSet(PermissionByActionMixin, mixins.ListModelMixin, mixins.RetrieveModelMixin, viewsets.GenericViewSet):
    """Admin: serial/IMEI-tracked units, warranty lookup, trade-ins and unit status changes."""

    serializer_class = StockUnitSerializer
    search_fields = ("serial", "product__title", "buyer_mobile", "buyer_name")
    filterset_fields = ("status", "product")
    permission_classes = [has_permission(INVENTORY_MANAGE)]
    permission_map = {"list": [has_permission(INVENTORY_VIEW)], "retrieve": [has_permission(INVENTORY_VIEW)], "lookup": [has_permission(INVENTORY_VIEW)]}

    def get_queryset(self) -> QuerySet[StockUnit]:
        return StockUnit.objects.select_related("product", "variant__color").prefetch_related("events")

    def _respond(self, unit: StockUnit, message: str = messages.UNIT_UPDATED, http_status: int = 200) -> Response:
        return success_response(self.get_serializer(self.get_queryset().get(pk=unit.pk)).data, message=message, http_status=http_status)

    @action(detail=False, methods=["get"])
    def lookup(self, request: Request) -> Response:
        """Find one unit by serial/IMEI: its history and whether the warranty is still running."""
        unit = self.get_queryset().filter(serial=service.normalize_serial(request.query_params.get("serial", ""))).first()
        if unit is None:
            raise DomainError(messages.UNIT_NOT_FOUND, 404)
        return success_response(self.get_serializer(unit).data)

    @action(detail=True, methods=["post"])
    def defective(self, request: Request, pk: str | None = None) -> Response:
        data = UnitNoteSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        return self._respond(service.set_defective(self.get_object(), request.user, data.validated_data["note"]))

    @action(detail=True, methods=["post"])
    def repair(self, request: Request, pk: str | None = None) -> Response:
        return self._respond(service.repair(self.get_object(), request.user))

    @action(detail=True, methods=["post"], url_path="write-off")
    def write_off(self, request: Request, pk: str | None = None) -> Response:
        data = UnitNoteSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        return self._respond(service.write_off(self.get_object(), request.user, data.validated_data["note"]))

    @action(detail=True, methods=["post"])
    def reinstate(self, request: Request, pk: str | None = None) -> Response:
        return self._respond(service.reinstate(self.get_object(), request.user))

    @action(detail=False, methods=["post"], url_path="trade-in")
    def trade_in(self, request: Request) -> Response:
        data = TradeInSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        v = data.validated_data
        unit = service.trade_in(
            product=v["product"], variant_id=v["variant"].pk if v["variant"] else None, serial=v["serial"], cost=v["cost"], seller_name=v["seller_name"], payment_account=v["payment_account"],
            entry_date=v["date"], actor=request.user, note=v["note"],
        )
        return self._respond(unit, messages.UNIT_TRADED_IN, 201)

    @action(detail=False, methods=["post"], url_path="assign-order")
    def assign_order(self, request: Request) -> Response:
        data = AssignSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        units = service.assign_order_item(data.validated_data["order_item"], data.validated_data["serials"], request.user)
        return success_response(StockUnitSerializer(units, many=True).data, message=messages.UNITS_ASSIGNED)
