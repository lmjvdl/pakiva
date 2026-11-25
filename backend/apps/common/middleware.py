from typing import Callable

from django.conf import settings
from django.http import HttpRequest, HttpResponse

PRIVATE_API_PREFIXES = (
    "/api/admin/", "/api/accounts/", "/api/cart/", "/api/shop/", "/api/support/", "/api/payments/",
)
PERMISSIONS_POLICY = "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()"


class RealIpMiddleware:
    """Trust the reverse proxy's X-Real-IP (only when TRUST_PROXY_HEADERS is on) so throttling and lockouts see client IPs."""

    def __init__(self, get_response: Callable[[HttpRequest], HttpResponse]) -> None:
        self.get_response = get_response

    def __call__(self, request: HttpRequest) -> HttpResponse:
        if settings.TRUST_PROXY_HEADERS:
            real_ip = request.META.get("HTTP_X_REAL_IP", "").strip()
            if real_ip:
                request.META["REMOTE_ADDR"] = real_ip
        return self.get_response(request)


class SecurityHeadersMiddleware:
    """Extra API hardening: locked-down CSP, Permissions-Policy and no-store caching for private endpoints."""

    def __init__(self, get_response: Callable[[HttpRequest], HttpResponse]) -> None:
        self.get_response = get_response

    def __call__(self, request: HttpRequest) -> HttpResponse:
        response = self.get_response(request)
        response.headers.setdefault("Permissions-Policy", PERMISSIONS_POLICY)
        if request.path.startswith("/api/"):
            response.headers.setdefault("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'")
            if request.path.startswith(PRIVATE_API_PREFIXES):
                response.headers["Cache-Control"] = "no-store"
        return response
