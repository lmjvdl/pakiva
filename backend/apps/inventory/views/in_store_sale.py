from rest_framework import mixins, status, viewsets
from rest_framework.decorators import action
from rest_framework.request import Request
from rest_framework.response import Response

from apps.common.responses import success_response
from apps.inventory import messages
from apps.inventory.codenames import COUNTER_SALE, INVENTORY_MANAGE, INVENTORY_VIEW
from apps.inventory.models import InStoreSale
from apps.inventory.serializers.in_store_sale import InStoreSaleInputSerializer, InStoreSaleSerializer
from apps.inventory.services.in_store_sale import record_in_store_sale, undo_in_store_sale
from apps.rbac.mixins import PermissionByActionMixin
from apps.rbac.permissions import has_any_permission


class InStoreSaleViewSet(PermissionByActionMixin, mixins.ListModelMixin, viewsets.GenericViewSet):
    """Admin: sell over the counter (removes stock, feeds the profit reports) and undo a mistaken sale."""

    queryset = InStoreSale.objects.select_related("actor")
    serializer_class = InStoreSaleSerializer
    filterset_fields = ("product",)
    search_fields = ("title", "option_name", "sku")
    permission_classes = [has_any_permission(COUNTER_SALE, INVENTORY_MANAGE)]
    permission_map = {"list": [has_any_permission(COUNTER_SALE, INVENTORY_VIEW)]}

    def create(self, request: Request) -> Response:
        serializer = InStoreSaleInputSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        variant = data.get("variant")
        sale = record_in_store_sale(
            product_id=data["product"].pk, variant_id=variant.pk if variant else None, quantity=data["quantity"],
            unit_price=data.get("unit_price"), actor=request.user, payment_account=data.get("payment_account"), serial=data["serial"],
        )
        return success_response(InStoreSaleSerializer(sale).data, message=messages.IN_STORE_SALE_RECORDED, http_status=status.HTTP_201_CREATED)

    @action(detail=True, methods=["post"])
    def undo(self, request: Request, pk: str | None = None) -> Response:
        sale = undo_in_store_sale(self.get_object(), request.user)
        return success_response(InStoreSaleSerializer(sale).data, message=messages.IN_STORE_SALE_UNDONE)
