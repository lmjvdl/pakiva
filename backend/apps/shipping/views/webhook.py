import hmac

from django.conf import settings
from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.exceptions import DomainError
from apps.common.responses import success_response
from apps.shipping.messages import WEBHOOK_ACCEPTED, WEBHOOK_UNAUTHORIZED
from apps.shipping.services.shipment import extract_parcel_numbers

TOKEN_HEADERS = ("HTTP_AUTHORIZATION", "HTTP_X_WEBHOOK_TOKEN", "HTTP_X_POSTEX_TOKEN", "HTTP_X_TOKEN")
BEARER_PREFIX = "Bearer "


def _presented_tokens(request: Request) -> list[str]:
    values = [request.META.get(header, "") for header in TOKEN_HEADERS]
    return [value.removeprefix(BEARER_PREFIX).strip() for value in values if value]


def _is_authentic(request: Request) -> bool:
    expected = settings.POSTEX_WEBHOOK_TOKEN
    return bool(expected) and any(hmac.compare_digest(token, expected) for token in _presented_tokens(request))


class PostexWebhookView(APIView):
    """Postex event hook. The body is only a hint: statuses are always re-read from the Postex API."""

    permission_classes = [AllowAny]
    authentication_classes: list = []
    throttle_classes: list = []

    def post(self, request: Request) -> Response:
        if not _is_authentic(request):
            raise DomainError(WEBHOOK_UNAUTHORIZED, status.HTTP_403_FORBIDDEN)
        from celery_tasks.shipping import sync_parcels

        sync_parcels.delay(extract_parcel_numbers(request.data) or None)
        return success_response(message=WEBHOOK_ACCEPTED)
