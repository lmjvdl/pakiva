from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.alerts import messages
from apps.alerts.models import ProductAlert
from apps.alerts.serializers.alert import AlertSerializer, AlertWriteSerializer
from apps.alerts.services import alerts as service
from apps.catalog.models import Product
from apps.common.responses import success_response
from apps.common.throttles import WriteThrottleMixin


class AlertListCreateView(WriteThrottleMixin, APIView):
    """GET: my pending alerts (optionally of one product). POST: ask to be notified."""

    permission_classes = [IsAuthenticated]

    def get(self, request: Request) -> Response:
        alerts = ProductAlert.objects.filter(user=request.user, notified_at__isnull=True)
        if product_id := request.query_params.get("product"):
            alerts = alerts.filter(product_id=product_id) if product_id.isdigit() else alerts.none()
        return success_response(AlertSerializer(alerts, many=True).data)

    def post(self, request: Request) -> Response:
        serializer = AlertWriteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        product = get_object_or_404(Product, pk=serializer.validated_data["product_id"], is_active=True)
        alert, message = service.subscribe(request.user, product, serializer.validated_data["kind"])
        return success_response(AlertSerializer(alert).data, message, status.HTTP_201_CREATED)


class AlertDetailView(APIView):
    """DELETE: cancel one of my alerts."""

    permission_classes = [IsAuthenticated]

    def delete(self, request: Request, pk: int) -> Response:
        get_object_or_404(ProductAlert, pk=pk, user=request.user).delete()
        return success_response(None, messages.ALERT_REMOVED)
