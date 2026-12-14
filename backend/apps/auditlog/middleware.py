from typing import Callable

from django.http import HttpRequest, HttpResponse

from apps.auditlog.services.record import record_admin_action, should_audit


class AdminAuditMiddleware:
    """Record every write request to the admin API after it ran (DRF has set request.user by then)."""

    def __init__(self, get_response: Callable[[HttpRequest], HttpResponse]) -> None:
        self.get_response = get_response

    def __call__(self, request: HttpRequest) -> HttpResponse:
        response = self.get_response(request)
        if should_audit(request):
            record_admin_action(request, response)
        return response
