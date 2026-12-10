from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.request import Request
from rest_framework.response import Response

from apps.common.responses import success_response
from apps.marketing import messages
from apps.marketing.codenames import MARKETING_MANAGE
from apps.marketing.models import DiscountCode, SmsCampaign
from apps.marketing.serializers.marketing import DiscountCodeSerializer, SmsCampaignSerializer
from apps.marketing.services import campaigns
from apps.rbac.permissions import has_permission


class DiscountCodeAdminViewSet(viewsets.ModelViewSet):
    queryset = DiscountCode.objects.order_by("-created_at")
    serializer_class = DiscountCodeSerializer
    permission_classes = [has_permission(MARKETING_MANAGE)]
    search_fields = ("code", "title")
    filterset_fields = ("is_active", "kind")


class SmsCampaignAdminViewSet(viewsets.ModelViewSet):
    queryset = SmsCampaign.objects.select_related("discount_code")
    serializer_class = SmsCampaignSerializer
    permission_classes = [has_permission(MARKETING_MANAGE)]
    search_fields = ("title",)
    filterset_fields = ("status",)

    def perform_create(self, serializer: SmsCampaignSerializer) -> None:
        serializer.save(created_by=self.request.user)

    @action(detail=True, methods=["get"])
    def audience(self, request: Request, pk: str | None = None) -> Response:
        """How many customers a send would reach right now."""
        return success_response({"count": campaigns.audience_users(self.get_object().audience).count()})

    @action(detail=True, methods=["post"])
    def send(self, request: Request, pk: str | None = None) -> Response:
        campaign = campaigns.start_campaign(self.get_object())
        return success_response(SmsCampaignSerializer(campaign).data, messages.CAMPAIGN_SENT)
