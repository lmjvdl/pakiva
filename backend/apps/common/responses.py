from typing import Any

from rest_framework import status
from rest_framework.response import Response

from apps.common import messages


def success_response(data: Any = None, message: str = messages.OK, http_status: int = status.HTTP_200_OK) -> Response:
    """Build a success response in the common envelope."""
    return Response({"success": True, "message": message, "data": data, "errors": None}, status=http_status)
