from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.request import Request
from rest_framework.response import Response

from apps.common import messages
from apps.common.exceptions import DomainError
from apps.common.responses import success_response
from apps.marketplace.codenames import MARKETPLACE_LOG_VIEW, MARKETPLACE_MANAGE
from apps.marketplace.models import FeedLog, Marketplace, PushLog
from apps.marketplace.selectors.feed import feed_products
from apps.marketplace.serializers.marketplace import FeedLogSerializer, MarketplaceSerializer, PushLogSerializer
from apps.marketplace.services.items import build_item
from apps.marketplace.services.torob_shop_api import TorobApiError, set_products_active, shop_status
from apps.catalog.models import Product
from apps.rbac.permissions import has_permission


class MarketplaceViewSet(viewsets.ModelViewSet):
    """Admin CRUD for marketplaces plus token rotation and a feed preview."""

    queryset = Marketplace.objects.prefetch_related("categories")
    serializer_class = MarketplaceSerializer
    permission_classes = [has_permission(MARKETPLACE_MANAGE)]
    pagination_class = None

    @action(detail=True, methods=["post"], url_path="regenerate-token")
    def regenerate_token(self, request: Request, pk: str | None = None) -> Response:
        marketplace = self.get_object()
        marketplace.regenerate_token()
        return success_response(self.get_serializer(marketplace).data, messages.MARKETPLACE_TOKEN_RENEWED)

    @action(detail=True, methods=["get"])
    def preview(self, request: Request, pk: str | None = None) -> Response:
        """First items exactly as the marketplace would receive them."""
        marketplace = self.get_object()
        queryset = feed_products(marketplace)
        return success_response({"total": queryset.count(), "items": [build_item(p, marketplace) for p in queryset[:5]]})

    @action(detail=True, methods=["get"], url_path="torob-status")
    def torob_status(self, request: Request, pk: str | None = None) -> Response:
        """The shop's status and product counts as Torob reports them (also proves the token)."""
        marketplace = self.get_object()
        if not marketplace.shop_api_token:
            raise DomainError(messages.TOROB_NOT_CONFIGURED)
        try:
            return success_response(shop_status(marketplace))
        except TorobApiError:
            raise DomainError(messages.TOROB_SYNC_FAILED, 502) from None

    @action(detail=True, methods=["post"], url_path="torob-sync")
    def torob_sync(self, request: Request, pk: str | None = None) -> Response:
        """Make Torob match the publishing switch: activate every product when on, deactivate every product when off."""
        marketplace = self.get_object()
        if not marketplace.shop_api_token:
            raise DomainError(messages.TOROB_NOT_CONFIGURED)
        ids = [str(pk_) for pk_ in Product.objects.values_list("pk", flat=True)]
        try:
            known = set_products_active(marketplace, ids, active=marketplace.publishing_enabled)
        except TorobApiError:
            raise DomainError(messages.TOROB_SYNC_FAILED, 502) from None
        return success_response({"sent": len(ids), "known_to_torob": known}, messages.TOROB_SYNC_DONE)


class FeedLogViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = FeedLog.objects.select_related("marketplace")
    serializer_class = FeedLogSerializer
    permission_classes = [has_permission(MARKETPLACE_LOG_VIEW)]
    filterset_fields = ("marketplace", "format")


class PushLogViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = PushLog.objects.select_related("marketplace")
    serializer_class = PushLogSerializer
    permission_classes = [has_permission(MARKETPLACE_LOG_VIEW)]
    filterset_fields = ("marketplace", "success")
