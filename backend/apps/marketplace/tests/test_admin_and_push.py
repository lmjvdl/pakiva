import json
from unittest.mock import MagicMock, patch

import httpx
import pytest
from django.core.cache import cache

from apps.catalog.tests.factories import ProductFactory
from apps.marketplace.models import Marketplace, PushLog
from apps.marketplace.services.push import push_product_update, sign


@pytest.mark.django_db
def test_admin_create_exposes_token_and_urls_but_hides_push_secret(admin) -> None:
    response = admin.post("/api/admin/marketplace/marketplaces/", {"name": "اسنپ", "slug": "snapp", "kind": "snapp", "push_secret": "topsecret"}, format="json")
    assert response.status_code == 201
    data = response.json()["data"]
    assert data["token"] and data["token"] in data["feed_urls"]["json"] and data["has_push_secret"] is True
    assert "topsecret" not in response.content.decode()


@pytest.mark.django_db
def test_markup_range_validated(admin) -> None:
    payload = {"name": "x", "slug": "x", "price_markup_percent": 500}
    assert admin.post("/api/admin/marketplace/marketplaces/", payload, format="json").status_code == 400


@pytest.mark.django_db
def test_regenerate_token_invalidates_old_url(admin, mp) -> None:
    old = mp.token
    response = admin.post(f"/api/admin/marketplace/marketplaces/{mp.pk}/regenerate-token/")
    mp.refresh_from_db()
    assert response.status_code == 200 and mp.token != old
    from rest_framework.test import APIClient
    assert APIClient().get(f"/api/marketplace/feed/{mp.slug}/", {"token": old}).status_code == 401


@pytest.mark.django_db
def test_preview_returns_items(admin, mp) -> None:
    ProductFactory()
    data = admin.get(f"/api/admin/marketplace/marketplaces/{mp.pk}/preview/").json()["data"]
    assert data["total"] == 1 and data["items"][0]["current_price"]


@pytest.mark.django_db
def test_admin_only(mp) -> None:
    from rest_framework.test import APIClient
    assert APIClient().get("/api/admin/marketplace/marketplaces/").status_code in (401, 403)


@pytest.mark.django_db
def test_push_signs_payload_and_logs_success(mp) -> None:
    mp.push_url, mp.push_secret = "https://partner.test/hook", "s3cret"
    mp.save()
    product = ProductFactory()
    ok = MagicMock(is_success=True, status_code=200, text="ok")
    with patch("apps.marketplace.services.push.httpx.post", return_value=ok) as post:
        assert push_product_update(mp.pk, product.pk)
    kwargs = post.call_args.kwargs
    body = kwargs["content"]
    assert kwargs["headers"]["X-Signature"] == sign("s3cret", body)
    assert json.loads(body)["event"] == "product.updated" and json.loads(body)["product"]["page_unique"] == str(product.pk)
    assert PushLog.objects.get().success is True


@pytest.mark.django_db
def test_push_removal_for_unlisted_product_and_failure_logging(mp) -> None:
    mp.push_url = "https://partner.test/hook"
    mp.save()
    hidden = ProductFactory(is_active=False)
    with patch("apps.marketplace.services.push.httpx.post", side_effect=httpx.ConnectError("down")) as post:
        assert push_product_update(mp.pk, hidden.pk) is False
    assert json.loads(post.call_args.kwargs["content"])["event"] == "product.removed"
    assert PushLog.objects.get().success is False and "down" in PushLog.objects.get().response


@pytest.mark.django_db(transaction=True)
def test_product_save_queues_debounced_push(mp, settings) -> None:
    mp.push_url = "https://partner.test/hook"
    mp.save()
    cache.clear()
    with patch("celery_tasks.marketplace.push_product.apply_async") as queued:
        product = ProductFactory()
        product.stock = 5
        product.save()
        product.price = 1234
        product.save()
    assert queued.call_count == 1


@pytest.mark.django_db
def test_no_push_without_url(mp) -> None:
    with patch("celery_tasks.marketplace.push_product.apply_async") as queued:
        ProductFactory()
    assert queued.call_count == 0 and Marketplace.objects.count() == 1
