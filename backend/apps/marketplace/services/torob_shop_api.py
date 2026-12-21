from typing import Any

import httpx
from django.conf import settings

from apps.marketplace.models import Marketplace

BASE_URL = "https://api.torob.com/shop-api/v1"
MAX_IDS_PER_REQUEST = 5000


class TorobApiError(Exception):
    """The Torob Shop API could not be reached or refused the request."""


def _call(marketplace: Marketplace, method: str, path: str, body: dict[str, Any] | None = None) -> dict[str, Any]:
    if not marketplace.shop_api_token:
        raise TorobApiError("missing token")
    headers = {"Authorization": f"Bearer {marketplace.shop_api_token}", "Content-Type": "application/json"}
    try:
        response = httpx.request(method, f"{BASE_URL}{path}", json=body, headers=headers, timeout=settings.EXTERNAL_HTTP_TIMEOUT)
        response.raise_for_status()
        return response.json()
    except (httpx.HTTPError, ValueError) as error:
        raise TorobApiError(str(error)[:300]) from error


def shop_status(marketplace: Marketplace) -> dict[str, Any]:
    """The shop's status on Torob and its product summary (also proves the token works)."""
    return _call(marketplace, "GET", "/shop/")


def set_products_active(marketplace: Marketplace, product_ids: list[str], *, active: bool) -> int:
    """Activate or deactivate products on Torob in batches; returns how many Torob knew about."""
    action = "activate" if active else "deactivate"
    found = 0
    for start in range(0, len(product_ids), MAX_IDS_PER_REQUEST):
        data = _call(marketplace, "POST", f"/products/{action}/", {"product_ids": product_ids[start : start + MAX_IDS_PER_REQUEST]})
        found += sum(1 for row in data.get("results", []) if row.get("found"))
    return found


def enforce_hold(marketplace: Marketplace) -> int:
    """Keep every product deactivated on Torob while `products_visible` is off (Torob activates newly imported ones).

    Returns how many products Torob knew about; 0 when there is nothing to enforce.
    """
    from apps.catalog.models import Product

    if marketplace.products_visible or not marketplace.shop_api_token or not marketplace.publishing_enabled:
        return 0
    ids = [str(pk) for pk in Product.objects.values_list("pk", flat=True)]
    return set_products_active(marketplace, ids, active=False) if ids else 0
