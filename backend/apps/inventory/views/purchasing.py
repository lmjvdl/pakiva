from django.db.models import ProtectedError, QuerySet
from rest_framework import mixins, viewsets
from rest_framework.decorators import action
from rest_framework.request import Request
from rest_framework.response import Response

from apps.common.exceptions import DomainError
from apps.common.responses import success_response
from apps.inventory import messages
from apps.inventory.codenames import INVENTORY_PURCHASE
from apps.inventory.models import StockReceipt, Supplier
from apps.inventory.serializers.purchasing import ReceiptSerializer, SupplierSerializer
from apps.inventory.services.receipt import confirm_receipt, delete_receipt
from apps.rbac.permissions import has_permission


class SupplierViewSet(viewsets.ModelViewSet):
    """Admin CRUD for suppliers."""

    queryset = Supplier.objects.all()
    serializer_class = SupplierSerializer
    search_fields = ("name", "phone")
    filterset_fields = ("is_active",)
    permission_classes = [has_permission(INVENTORY_PURCHASE)]

    def perform_destroy(self, instance: Supplier) -> None:
        try:
            instance.delete()
        except ProtectedError as error:
            raise DomainError(messages.SUPPLIER_IN_USE) from error


class ReceiptViewSet(
    mixins.ListModelMixin, mixins.RetrieveModelMixin, mixins.CreateModelMixin, mixins.UpdateModelMixin, mixins.DestroyModelMixin,
    viewsets.GenericViewSet,
):
    """Admin: goods-received receipts. Drafts are editable; confirming adds the stock."""

    serializer_class = ReceiptSerializer
    search_fields = ("number", "invoice_number", "supplier__name")
    filterset_fields = ("status", "supplier")
    ordering_fields = ("created_at", "confirmed_at")
    permission_classes = [has_permission(INVENTORY_PURCHASE)]
    http_method_names = ["get", "post", "patch", "put", "delete", "head", "options"]

    def get_queryset(self) -> QuerySet[StockReceipt]:
        return StockReceipt.objects.select_related("supplier", "created_by").prefetch_related("lines__product", "lines__variant__color")

    def perform_destroy(self, instance: StockReceipt) -> None:
        delete_receipt(instance)

    @action(detail=True, methods=["post"])
    def confirm(self, request: Request, pk: str | None = None) -> Response:
        """Book the receipt into stock."""
        receipt = confirm_receipt(self.get_object(), request.user)
        return success_response(self.get_serializer(self.get_queryset().get(pk=receipt.pk)).data, message=messages.RECEIPT_CONFIRMED)
