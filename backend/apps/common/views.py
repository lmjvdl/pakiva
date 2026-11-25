from rest_framework.permissions import AllowAny
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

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
