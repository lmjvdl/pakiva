from django.http import HttpResponse
from rest_framework import status
from rest_framework.request import Request
from rest_framework.views import APIView

from apps.common.exceptions import DomainError
from apps.orders.codenames import ORDER_MANAGE
from apps.rbac.permissions import has_permission
from apps.errorlog.models import ErrorOperation
from apps.shipping.messages import LABEL_UNAVAILABLE, NO_SHIPMENT
from apps.shipping.models import Shipment
from apps.shipping.services.error_log import log_postex_failure
from apps.shipping.services.postex import PostexError, postex_label


class ShipmentLabelView(APIView):
    """Admin: the Postex PDF label of an order's parcel, to print and stick on the package."""

    permission_classes = [has_permission(ORDER_MANAGE)]

    def get(self, request: Request, order_id: int) -> HttpResponse:
        shipment = Shipment.objects.filter(order_id=order_id).select_related("order__user", "order__shipping_provider_ref").first()
        if shipment is None:
            raise DomainError(NO_SHIPMENT, status.HTTP_404_NOT_FOUND)
        try:
            pdf = postex_label(shipment.parcel_no)
        except PostexError as error:
            log_postex_failure(ErrorOperation.LABEL, error.failure, order=shipment.order, parcel_no=shipment.parcel_no)
            raise DomainError(LABEL_UNAVAILABLE, status.HTTP_502_BAD_GATEWAY) from None
        response = HttpResponse(pdf, content_type="application/pdf")
        response["Content-Disposition"] = f'inline; filename="label-{shipment.parcel_no}.pdf"'
        return response
