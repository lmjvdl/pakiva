import hashlib
import hmac
import json

import httpx
from django.conf import settings
from django.core.cache import cache

from apps.catalog.models import Product
from apps.marketplace.models import Marketplace, PushLog
from apps.marketplace.selectors.feed import active_push_targets, feed_products
from apps.marketplace.services.items import build_item


def sign(secret: str, body: bytes) -> str:
    return "sha256=" + hmac.new(secret.encode(), body, hashlib.sha256).hexdigest()


def schedule_pushes(product_id: int) -> None:
    """Queue one push per target marketplace; bursts of saves are debounced per product."""
    from celery_tasks.marketplace import push_product

    for marketplace in active_push_targets():
        key = f"mp-push:{marketplace.pk}:{product_id}"
        if cache.add(key, 1, settings.MARKETPLACE_PUSH_DEBOUNCE_SECONDS):
            push_product.apply_async(args=[marketplace.pk, product_id], countdown=settings.MARKETPLACE_PUSH_DEBOUNCE_SECONDS)


def push_product_update(marketplace_id: int, product_id: int) -> bool:
    """POST the product's current feed item (or a removal event) to the marketplace webhook."""
    marketplace = Marketplace.objects.filter(pk=marketplace_id, is_active=True).exclude(push_url="").first()
    if marketplace is None:
        return False
    product = feed_products(marketplace).filter(pk=product_id).first()
    if product is None:
        payload = {"event": "product.removed", "page_unique": str(product_id)}
    else:
        payload = {"event": "product.updated", "product": build_item(product, marketplace)}
    body = json.dumps(payload, ensure_ascii=False).encode()
    headers = {"Content-Type": "application/json"}
    if marketplace.push_secret:
        headers["X-Signature"] = sign(marketplace.push_secret, body)
    try:
        response = httpx.post(marketplace.push_url, content=body, headers=headers, timeout=settings.EXTERNAL_HTTP_TIMEOUT)
        ok, code, text = response.is_success, response.status_code, response.text[:500]
    except httpx.HTTPError as error:
        ok, code, text = False, None, str(error)[:500]
    PushLog.objects.create(marketplace=marketplace, product_id=product_id, success=ok, status_code=code, response=text)
    return ok
