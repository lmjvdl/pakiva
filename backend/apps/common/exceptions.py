from typing import Any

from rest_framework import exceptions, status
from rest_framework.response import Response
from rest_framework.views import exception_handler

from apps.common import messages

_MESSAGE_BY_STATUS = {
    status.HTTP_400_BAD_REQUEST: messages.VALIDATION_ERROR,
    status.HTTP_401_UNAUTHORIZED: messages.NOT_AUTHENTICATED,
    status.HTTP_403_FORBIDDEN: messages.PERMISSION_DENIED,
    status.HTTP_404_NOT_FOUND: messages.NOT_FOUND,
    status.HTTP_429_TOO_MANY_REQUESTS: messages.THROTTLED,
}


class DomainError(exceptions.APIException):
    """Business-rule failure carrying a Persian, user-facing message."""

    status_code = status.HTTP_400_BAD_REQUEST

    def __init__(self, message: str, http_status: int = status.HTTP_400_BAD_REQUEST) -> None:
        super().__init__(detail=message)
        self.status_code = http_status


def api_exception_handler(exc: Exception, context: dict[str, Any]) -> Response | None:
    """Return errors in the common envelope with a Persian message."""
    response = exception_handler(exc, context)
    if response is None:
        return None
    message = str(exc.detail) if isinstance(exc, DomainError) else _MESSAGE_BY_STATUS.get(response.status_code, messages.SERVER_ERROR)
    if isinstance(exc, exceptions.ValidationError):
        errors = response.data
    else:
        errors = None
    response.data = {"success": False, "message": message, "data": None, "errors": errors}
    return response
