from rest_framework import viewsets
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.responses import success_response
from apps.rbac.permissions import has_permission
from apps.shipping.codenames import SHIPPING_MANAGE
from apps.shipping.models import ShippingOrigin, ShippingProvider
from apps.shipping.serializers.provider import ShippingOriginSerializer, ShippingProviderSerializer


class ShippingProviderViewSet(viewsets.ModelViewSet):
    """Admin CRUD for shipping providers."""

    queryset = ShippingProvider.objects.all()
    serializer_class = ShippingProviderSerializer
    permission_classes = [has_permission(SHIPPING_MANAGE)]
    pagination_class = None
    filterset_fields = ("kind",)


class ShippingOriginView(APIView):
    """Admin: read/update the shipping origin."""

    permission_classes = [has_permission(SHIPPING_MANAGE)]

    def get(self, request: Request) -> Response:
        return success_response(ShippingOriginSerializer(ShippingOrigin.load()).data)

    def put(self, request: Request) -> Response:
        serializer = ShippingOriginSerializer(ShippingOrigin.load(), data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return success_response(serializer.data, "مبدأ ارسال ذخیره شد.")
