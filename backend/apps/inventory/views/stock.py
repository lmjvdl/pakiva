from django.db import transaction
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework import mixins, status, viewsets
from rest_framework.decorators import action
from rest_framework.filters import OrderingFilter
from rest_framework.request import Request
from rest_framework.response import Response

from apps.catalog.filters import AttributeFilterBackend, NormalizedSearchFilter
from apps.catalog.codenames import PRODUCT_COST_VIEW, PRODUCT_MANAGE
from apps.catalog.models import Product
from apps.catalog.views.facets import FacetsActionMixin
from apps.common import messages as common_messages
from apps.common.responses import success_response
from apps.inventory import messages
from apps.inventory.codenames import COUNTER_SALE, INVENTORY_MANAGE, INVENTORY_VIEW
from apps.inventory.filters.stock import MovementFilter, StockFilter
from apps.inventory.models import MovementKind, StockMovement
from apps.inventory.selectors.stock import stock_overview, stock_queryset
from apps.inventory.serializers.stock import AdjustInputSerializer, AdjustUnitsInputSerializer, ReorderLevelInputSerializer, StockMovementSerializer, StockUnitSerializer
from apps.inventory.services.audit import find_mismatches, fix_mismatches
from apps.inventory.services.stock import change_stock
from apps.rbac.mixins import PermissionByActionMixin
from apps.rbac.permissions import has_any_permission, has_permission
from apps.rbac.services.access import user_has_permission

VIEW = [has_permission(INVENTORY_VIEW)]
MANAGE = [has_permission(INVENTORY_MANAGE)]


class StockViewSet(FacetsActionMixin, PermissionByActionMixin, mixins.ListModelMixin, mixins.RetrieveModelMixin, viewsets.GenericViewSet):
    """Admin: the warehouse list with quick actions (adjust, reorder level, consistency check)."""

    serializer_class = StockUnitSerializer
    filterset_class = StockFilter
    filter_backends = [DjangoFilterBackend, AttributeFilterBackend, NormalizedSearchFilter, OrderingFilter]
    search_fields = ("title", "sku", "variants__option_name")
    ordering_fields = ("stock", "title", "created_at", "sold_count")
    permission_classes = VIEW
    permission_map = {
        # The counter searches and filters products here.
        "list": [has_any_permission(INVENTORY_VIEW, COUNTER_SALE)], "facets": [has_any_permission(INVENTORY_VIEW, COUNTER_SALE)],
        "adjust_units": [has_any_permission(INVENTORY_MANAGE, PRODUCT_MANAGE)],  # quick stock edit of the product list
        "adjust": MANAGE, "reorder_level": MANAGE, "audit_fix": MANAGE,
    }

    def get_queryset(self):
        return stock_queryset()

    @action(detail=False, methods=["get"])
    def overview(self, request: Request) -> Response:
        """Headline numbers shown above the list."""
        overview = stock_overview()
        if not user_has_permission(request.user, PRODUCT_COST_VIEW):
            overview.pop("cost_value")
        return success_response(overview)

    @action(detail=False, methods=["post"])
    def adjust(self, request: Request) -> Response:
        """Add or remove units with a reason (correction, damage, loss, customer return)."""
        serializer = AdjustInputSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        variant = data.get("variant")
        movement = change_stock(
            product_id=data["product"].pk, variant_id=variant.pk if variant else None, delta=data["delta"], kind=data["kind"],
            actor=request.user, note=data.get("note", ""),
        )
        return success_response(StockMovementSerializer(movement, context={"request": request}).data, message=messages.STOCK_ADJUSTED, http_status=status.HTTP_201_CREATED)

    @action(detail=False, methods=["post"], url_path="adjust-units")
    def adjust_units(self, request: Request) -> Response:
        """Correct the stock of several varieties/colors of a product at once (all or nothing)."""
        serializer = AdjustUnitsInputSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        with transaction.atomic():
            for change in data["changes"]:
                change_stock(
                    product_id=data["product"].pk, variant_id=change["variant"].pk if change["variant"] else None, delta=change["delta"],
                    kind=MovementKind.ADJUSTMENT, actor=request.user, note=data["note"],
                )
        return success_response(message=messages.STOCK_ADJUSTED)

    @action(detail=False, methods=["post"], url_path="reorder-level")
    def reorder_level(self, request: Request) -> Response:
        """Set the product's low-stock alert level (0 = global default)."""
        serializer = ReorderLevelInputSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        product: Product = serializer.validated_data["product"]
        Product.objects.filter(pk=product.pk).update(reorder_level=serializer.validated_data["reorder_level"])
        return success_response(StockUnitSerializer(stock_queryset().get(pk=product.pk), context={"request": request}).data, message=messages.REORDER_LEVEL_SAVED)

    @action(detail=False, methods=["get"])
    def audit(self, request: Request) -> Response:
        """Units whose stock does not match their ledger history (should always be empty)."""
        rows = find_mismatches()
        return success_response({"count": len(rows), "results": rows}, message=messages.AUDIT_CLEAN if not rows else common_messages.OK)

    @action(detail=False, methods=["post"], url_path="audit/fix")
    def audit_fix(self, request: Request) -> Response:
        """Bring the ledger in line with the stock counters."""
        fix_mismatches()
        return success_response(message=messages.AUDIT_FIXED)


class MovementViewSet(PermissionByActionMixin, mixins.ListModelMixin, mixins.RetrieveModelMixin, viewsets.GenericViewSet):
    """Admin: the immutable history of every stock change."""

    queryset = StockMovement.objects.select_related("actor")
    serializer_class = StockMovementSerializer
    filterset_class = MovementFilter
    search_fields = ("product_title", "option_name", "sku", "reference", "note")
    ordering_fields = ("created_at", "delta")
    permission_classes = VIEW
