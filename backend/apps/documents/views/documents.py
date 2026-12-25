from django.shortcuts import get_object_or_404
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.permissions import BasePermission
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.documents import messages
from apps.documents.codenames import DOCUMENTS_PRINT, DOCUMENTS_PROFILE
from apps.documents.models import StoreProfile
from apps.documents.serializers.store import StoreProfileSerializer
from apps.documents.services import printing
from apps.common.responses import success_response
from apps.installments.models import InstallmentContract
from apps.inventory.codenames import COUNTER_SALE
from apps.inventory.models import InStoreSale
from apps.orders.codenames import ORDER_VIEW
from apps.orders.models import Order
from apps.rbac.permissions import has_any_permission, has_permission


class StoreProfileView(APIView):
    """Admin: the shop identity printed on invoices and contract sheets (singleton, logo upload)."""

    parser_classes = (MultiPartParser, FormParser, JSONParser)

    def get_permissions(self) -> list[BasePermission]:
        code = DOCUMENTS_PRINT if self.request.method == "GET" else DOCUMENTS_PROFILE
        return [has_permission(code)()]

    def get(self, request: Request) -> Response:
        return success_response(StoreProfileSerializer(StoreProfile.load(), context={"request": request}).data)

    def put(self, request: Request) -> Response:
        serializer = StoreProfileSerializer(StoreProfile.load(), data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return success_response(serializer.data, message=messages.PROFILE_SAVED)


class _DocumentView(APIView):
    permission_classes = [has_permission(DOCUMENTS_PRINT)]

    def respond(self, request: Request, data: dict[str, object]) -> Response:
        """Add the logo as a media path: this API answers an internal host name, so an absolute URL would not open in a browser."""
        logo = StoreProfile.load().logo
        data["store"]["logo"] = logo.url if logo else ""
        return success_response(data)


class ContractDocumentView(_DocumentView):
    def get(self, request: Request, pk: int) -> Response:
        contract = get_object_or_404(InstallmentContract.objects.select_related("party"), pk=pk)
        return self.respond(request, printing.contract_document(contract))


class OrderDocumentView(_DocumentView):
    permission_classes = [has_any_permission(DOCUMENTS_PRINT, ORDER_VIEW)]

    def get(self, request: Request, pk: int) -> Response:
        return self.respond(request, printing.order_document(get_object_or_404(Order.objects.prefetch_related("items"), pk=pk)))


class InStoreSaleDocumentView(_DocumentView):
    permission_classes = [has_any_permission(DOCUMENTS_PRINT, COUNTER_SALE)]

    def get(self, request: Request, pk: int) -> Response:
        return self.respond(request, printing.in_store_sale_document(get_object_or_404(InStoreSale, pk=pk)))
