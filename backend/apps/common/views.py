from rest_framework import serializers
from rest_framework.permissions import AllowAny, BasePermission
from rest_framework.throttling import AnonRateThrottle
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common import presence
from apps.common.responses import success_response


class HealthView(APIView):
    """Liveness probe used by Docker and nginx."""

    permission_classes = [AllowAny]
    throttle_classes: list = []

    def get(self, request: Request) -> Response:
        return success_response({"status": "ok"})


def json_not_found(request, exception=None):
    """Return the common envelope for unknown URLs."""
    from django.http import JsonResponse

    from apps.common import messages

    return JsonResponse({"success": False, "message": messages.NOT_FOUND, "data": None, "errors": None}, status=404)


class _PingSerializer(serializers.Serializer):
    id = serializers.RegexField(r"^[A-Za-z0-9-]{8,64}$")


class PresenceThrottle(AnonRateThrottle):
    scope = "presence"


class PresencePingView(APIView):
    """Anonymous heartbeat from the storefront; the random id is never tied to a person."""

    permission_classes = [AllowAny]
    throttle_classes = [PresenceThrottle]

    def post(self, request: Request) -> Response:
        serializer = _PingSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        presence.touch(serializer.validated_data["id"])
        return success_response(None)


class IsSuperuser(BasePermission):
    def has_permission(self, request: Request, view: APIView) -> bool:
        return bool(request.user and request.user.is_authenticated and request.user.is_superuser)


class OnlineVisitorsView(APIView):
    """Number of visitors currently on the site (admin panel header)."""

    permission_classes = [IsSuperuser]

    def get(self, request: Request) -> Response:
        return success_response({"online": presence.online_count()})
