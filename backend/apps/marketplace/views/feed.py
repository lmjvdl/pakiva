import hmac
import time

from django.conf import settings
from django.http import HttpResponse, JsonResponse
from rest_framework.permissions import AllowAny
from rest_framework.request import Request
from rest_framework.views import APIView

from apps.common import messages
from apps.marketplace.models import FeedFormat, FeedLog, Marketplace
from apps.marketplace.selectors.feed import feed_products
from apps.marketplace.services.items import build_item
from apps.marketplace.services.renderers import render_csv, render_json, render_xml

DEFAULT_PAGE_SIZE = 100


def _error(message: str, status: int) -> JsonResponse:
    return JsonResponse({"success": False, "message": message, "data": None, "errors": None}, status=status)


def _token(request: Request) -> str:
    header = request.headers.get("Authorization", "")
    if header.lower().startswith("bearer "):
        return header[7:].strip()
    return request.headers.get("X-Feed-Token") or request.query_params.get("token", "")


class FeedView(APIView):
    """Token-protected product feed for a marketplace (JSON / XML / CSV). Responses are not envelope-wrapped."""

    permission_classes = [AllowAny]
    authentication_classes: list = []
    throttle_classes: list = []

    def get(self, request: Request, slug: str) -> HttpResponse:
        marketplace = Marketplace.objects.filter(slug=slug, is_active=True).first()
        if marketplace is None:
            return _error(messages.FEED_NOT_FOUND, 404)
        if not hmac.compare_digest(_token(request).encode(), marketplace.token.encode()):
            return _error(messages.FEED_UNAUTHORIZED, 401)
        try:
            page = max(1, int(request.query_params.get("page", 1)))
            size = min(int(request.query_params.get("page_size", DEFAULT_PAGE_SIZE)), settings.MARKETPLACE_FEED_MAX_PAGE_SIZE)
            if size < 1:
                raise ValueError
        except ValueError:
            return _error(messages.FEED_BAD_PARAMS, 400)
        fmt = request.query_params.get("format", marketplace.default_format)
        if fmt not in dict(FeedFormat.choices):
            return _error(messages.FEED_BAD_PARAMS, 400)

        started = time.monotonic()
        queryset = feed_products(marketplace)
        total = queryset.count()
        items = [build_item(p, marketplace) for p in queryset[(page - 1) * size : page * size]]
        max_pages = max(1, -(-total // size))
        if fmt == FeedFormat.XML:
            response: HttpResponse = render_xml(items, title=marketplace.name, link=settings.FRONTEND_URL)
        elif fmt == FeedFormat.CSV:
            response = render_csv(items)
        else:
            response = JsonResponse(render_json(items, total=total, page=page, max_pages=max_pages), json_dumps_params={"ensure_ascii": False})
        response["X-Total-Count"] = str(total)
        response["X-Max-Pages"] = str(max_pages)
        FeedLog.objects.create(
            marketplace=marketplace, format=fmt, page=page, items=len(items), duration_ms=int((time.monotonic() - started) * 1000),
            ip=request.META.get("REMOTE_ADDR"), user_agent=request.headers.get("User-Agent", "")[:300],
        )
        return response
