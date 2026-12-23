from typing import Any
from urllib.parse import parse_qs, unquote, urlparse

from django.http import JsonResponse
from rest_framework.permissions import AllowAny
from rest_framework.request import Request
from rest_framework.views import APIView

from apps.marketplace.models import Marketplace, MarketplaceKind
from apps.marketplace.selectors.torob import parse_unit_id, torob_units, unit_id, units_after, units_by_id, units_by_page
from apps.marketplace.services.torob_auth import is_valid_torob_token
from apps.marketplace.services.torob_items import VARIANT_PARAM, build_torob_item

API_VERSION = "torob_api_v3"
PAGE_SIZE = 100
SORTS = {"date_added_desc": ("-created_at", "-id"), "date_updated_desc": ("-updated_at", "-id"), "product_id_desc": ("-id",)}  # variants of one product follow each other


class BadRequest(Exception):
    pass


def _result(items: list[dict[str, Any]], *, page: int | None, total: int | None, max_pages: int | None, next_cursor: str | None = None) -> JsonResponse:
    return JsonResponse(
        {"api_version": API_VERSION, "current_page": page, "total": total, "max_pages": max_pages, "next_cursor": next_cursor, "products": items},
        json_dumps_params={"ensure_ascii": False},
    )


def _page_from_url(url: str) -> tuple[str, str | None]:
    """(slug, variant id or None) of a product page address."""
    parts = urlparse(url)
    return unquote(parts.path.rstrip("/").rsplit("/", 1)[-1]), parse_qs(parts.query).get(VARIANT_PARAM, [None])[0]


def _string_list(value: Any) -> list[str]:
    if not isinstance(value, list) or not value or not all(isinstance(v, str) and v for v in value):
        raise BadRequest("expected a non-empty list of strings")
    return value


class TorobProductsView(APIView):
    """Torob Product API v3: Torob signs each request with a JWT and pulls our products."""

    permission_classes = [AllowAny]
    authentication_classes: list = []
    throttle_classes: list = []

    def post(self, request: Request) -> JsonResponse:
        if not is_valid_torob_token(request.headers.get("X-Torob-Token", ""), request.headers.get("X-Torob-Token-Version", ""), request.get_host()):
            return JsonResponse({"error": "unauthorized"}, status=401)
        marketplace = Marketplace.objects.filter(kind=MarketplaceKind.TOROB, is_active=True).order_by("id").first()
        if marketplace is None:
            return JsonResponse({"error": "not found"}, status=404)
        body = request.data if isinstance(request.data, dict) else {}
        try:
            return self._handle(marketplace, body)
        except BadRequest as error:
            return JsonResponse({"error": str(error)}, status=400)

    def _handle(self, marketplace: Marketplace, body: dict[str, Any]) -> JsonResponse:
        if not body or set(body) - {"page_urls", "page_uniques", "page", "cursor", "sort"}:
            raise BadRequest("invalid request body")
        # While publishing is off the partner sees an empty catalog, so nothing is listed.
        units = torob_units(marketplace)
        queryset = units if marketplace.publishing_enabled else units.none()
        if "page_urls" in body or "page_uniques" in body:
            if len(set(body) & {"page_urls", "page_uniques"}) != 1 or len(body) != 1:
                raise BadRequest("send exactly one lookup field")
            if "page_urls" in body:
                found = units_by_page(queryset, [_page_from_url(u) for u in _string_list(body["page_urls"])])
            else:
                found = units_by_id(queryset, _string_list(body["page_uniques"]))
            items = [build_torob_item(p, marketplace) for p in found]
            return _result(items, page=1, total=len(items), max_pages=1)
        sort = body.get("sort")
        if sort not in SORTS:
            raise BadRequest("sort parameter is not provided or invalid")
        if "page" in body:
            return self._by_page(marketplace, queryset, body, sort)
        return self._by_cursor(marketplace, queryset, body, sort)

    @staticmethod
    def _by_page(marketplace: Marketplace, queryset, body: dict[str, Any], sort: str) -> JsonResponse:
        page = body.get("page")
        if not isinstance(page, int) or isinstance(page, bool) or page < 1:
            raise BadRequest("page must be a positive integer")
        total = queryset.count()
        rows = queryset.order_by(*SORTS[sort], "-unit_variant")[(page - 1) * PAGE_SIZE : page * PAGE_SIZE]
        return _result([build_torob_item(p, marketplace) for p in rows], page=page, total=total, max_pages=max(1, -(-total // PAGE_SIZE)))

    @staticmethod
    def _by_cursor(marketplace: Marketplace, queryset, body: dict[str, Any], sort: str) -> JsonResponse:
        if sort != "product_id_desc" or set(body) - {"cursor", "sort"}:
            raise BadRequest("cursor requires sort product_id_desc only")
        cursor = body.get("cursor")
        if cursor is not None:
            position = parse_unit_id(cursor) if isinstance(cursor, str) else None
            if position is None:
                raise BadRequest("invalid cursor")
            queryset = units_after(queryset, position)
        rows = list(queryset[: PAGE_SIZE + 1])
        has_more = len(rows) > PAGE_SIZE
        rows = rows[:PAGE_SIZE]
        return _result([build_torob_item(p, marketplace) for p in rows], page=None, total=None, max_pages=None, next_cursor=unit_id(rows[-1].pk, rows[-1].unit_variant) if has_more else None)
