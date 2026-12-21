from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.throttling import AnonRateThrottle
from rest_framework.views import APIView

from apps.common.exceptions import DomainError
from apps.common.responses import success_response
from apps.shipping.messages import TRACKING_NOT_FOUND
from apps.shipping.services.tracking import carrier_tracking_url


class TrackingRedirectView(APIView):
    """Public: where the carrier shows the parcel with this tracking code (the site then redirects there)."""

    permission_classes = [AllowAny]
    authentication_classes: list = []
    throttle_classes = [AnonRateThrottle]

    def get(self, request: Request, code: str) -> Response:
        url = carrier_tracking_url(code)
        if url is None:
            raise DomainError(TRACKING_NOT_FOUND, status.HTTP_404_NOT_FOUND)
        return success_response({"url": url})
