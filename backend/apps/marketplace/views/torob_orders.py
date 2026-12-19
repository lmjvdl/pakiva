from django.http import JsonResponse
from django.utils.dateparse import parse_datetime
from rest_framework.permissions import AllowAny
from rest_framework.request import Request
from rest_framework.views import APIView

from apps.marketplace.models import Marketplace, MarketplaceKind
from apps.marketplace.services.torob_auth import is_valid_torob_token
from apps.marketplace.services.torob_orders import build_torob_order, tracked_orders

MAX_LIMIT = 1000


def _bad(message: str) -> JsonResponse:
    return JsonResponse({"success": False, "error": message}, status=400)


class TorobOrdersView(APIView):
    """Torob Order Tracking API v1: Torob polls orders that came from its clicks. Off until the shop enables it."""

    permission_classes = [AllowAny]
    authentication_classes: list = []
    throttle_classes: list = []

    def get(self, request: Request) -> JsonResponse:
        if not is_valid_torob_token(request.headers.get("X-Torob-Token", ""), request.headers.get("X-Torob-Token-Version", ""), request.get_host()):
            return JsonResponse({"success": False, "error": "unauthorized"}, status=401)
        marketplace = Marketplace.objects.filter(kind=MarketplaceKind.TOROB, is_active=True).order_by("id").first()
        if marketplace is None or not marketplace.order_tracking_enabled:
            return JsonResponse({"success": False, "error": "forbidden"}, status=403)
        raw_after = request.query_params.get("purchase_timestamp_gt", "")
        after = parse_datetime(raw_after.replace(" ", "+")) if raw_after else None
        if after is None or after.tzinfo is None:
            return _bad("purchase_timestamp_gt must be an ISO 8601 UTC timestamp")
        try:
            limit = int(request.query_params.get("limit", ""))
        except ValueError:
            return _bad("limit must be an integer")
        if not 1 <= limit <= MAX_LIMIT:
            return _bad("limit must be between 1 and 1000")
        data = [build_torob_order(order) for order in tracked_orders(after)[:limit]]
        return JsonResponse({"success": True, "data": data}, json_dumps_params={"ensure_ascii": False})
