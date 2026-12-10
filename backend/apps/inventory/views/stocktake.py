from django.db.models import Count, F, Q, QuerySet
from rest_framework import mixins, status, viewsets
from rest_framework.decorators import action
from rest_framework.request import Request
from rest_framework.response import Response

from apps.common.responses import success_response
from apps.inventory import messages
from apps.inventory.codenames import INVENTORY_MANAGE, INVENTORY_VIEW
from apps.inventory.models import Stocktake
from apps.inventory.serializers.stocktake import (
    CountsInputSerializer, StocktakeCreateSerializer, StocktakeDetailSerializer, StocktakeEditSerializer, StocktakeSerializer,
)
from apps.inventory.services.stocktake import apply_stocktake, cancel_stocktake, save_counts, start_stocktake
from apps.rbac.mixins import PermissionByActionMixin
from apps.rbac.permissions import has_permission

VIEW = [has_permission(INVENTORY_VIEW)]
MANAGE = [has_permission(INVENTORY_MANAGE)]


class StocktakeViewSet(
    PermissionByActionMixin, mixins.ListModelMixin, mixins.RetrieveModelMixin, mixins.CreateModelMixin, mixins.UpdateModelMixin,
    viewsets.GenericViewSet,
):
    """Admin: physical count sessions. Create, count, then apply the differences (or cancel)."""

    search_fields = ("number", "title")
    filterset_fields = ("status",)
    ordering_fields = ("created_at", "applied_at")
    http_method_names = ["get", "post", "patch", "head", "options"]
    permission_classes = MANAGE
    permission_map = {"list": VIEW, "retrieve": VIEW}

    def get_queryset(self) -> QuerySet[Stocktake]:
        queryset = Stocktake.objects.select_related("created_by").annotate(
            lines_total=Count("lines"),
            lines_counted=Count("lines", filter=Q(lines__counted__isnull=False)),
            lines_different=Count("lines", filter=Q(lines__counted__isnull=False) & ~Q(lines__counted=F("lines__expected"))),
        ).order_by("-created_at", "-id")
        return queryset.prefetch_related("lines") if self.action == "retrieve" else queryset

    def get_serializer_class(self):
        if self.action == "partial_update":
            return StocktakeEditSerializer
        return StocktakeDetailSerializer if self.action == "retrieve" else StocktakeSerializer

    def _detail(self, stocktake: Stocktake, request: Request):
        return StocktakeDetailSerializer(self.get_queryset().prefetch_related("lines").get(pk=stocktake.pk), context={"request": request}).data

    def create(self, request: Request, *args, **kwargs) -> Response:
        serializer = StocktakeCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        stocktake = start_stocktake(user=request.user, **serializer.validated_data)
        return success_response(self._detail(stocktake, request), http_status=status.HTTP_201_CREATED)

    def partial_update(self, request: Request, *args, **kwargs) -> Response:
        """Edit the title and note of a session (any status; the counts and stock are untouched)."""
        stocktake = self.get_object()
        serializer = self.get_serializer(stocktake, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return success_response(self._detail(stocktake, request), message=messages.STOCKTAKE_UPDATED)

    @action(detail=True, methods=["post"])
    def counts(self, request: Request, pk: str | None = None) -> Response:
        """Save counted quantities for some or all lines."""
        serializer = CountsInputSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        stocktake = self.get_object()
        save_counts(stocktake, serializer.validated_data["counts"])
        return success_response(self._detail(stocktake, request), message=messages.STOCKTAKE_COUNTS_SAVED)

    @action(detail=True, methods=["post"])
    def apply(self, request: Request, pk: str | None = None) -> Response:
        """Book the differences into stock and close the session."""
        stocktake = apply_stocktake(self.get_object(), request.user)
        return success_response(self._detail(stocktake, request), message=messages.STOCKTAKE_APPLIED)

    @action(detail=True, methods=["post"])
    def cancel(self, request: Request, pk: str | None = None) -> Response:
        """Close the session without touching stock."""
        stocktake = cancel_stocktake(self.get_object())
        return success_response(self._detail(stocktake, request), message=messages.STOCKTAKE_CANCELLED)
