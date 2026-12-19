import time
from datetime import timedelta
from unittest.mock import patch

import jwt
import pytest
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey
from cryptography.hazmat.primitives import serialization
from rest_framework.test import APIClient

from apps.catalog.tests.factories import ProductFactory
from apps.catalog.models import Product
from apps.marketplace.services import torob_auth
from apps.marketplace.services.torob_shop_api import TorobApiError

URL = "/api/marketplace/torob/v3/products"
HOST = "testserver"


@pytest.fixture
def signer(monkeypatch):
    key = Ed25519PrivateKey.generate()
    public = key.public_key().public_bytes(serialization.Encoding.PEM, serialization.PublicFormat.SubjectPublicKeyInfo).decode()
    monkeypatch.setattr(torob_auth, "TOROB_PUBLIC_KEY", public)

    def make(aud: str = HOST, exp_in: int = 300) -> str:
        now = int(time.time())
        return jwt.encode({"aud": aud, "exp": now + exp_in, "nbf": now - 10}, key, algorithm="EdDSA", headers={"v": 1})

    return make


def post(token: str | None, body: dict, version: str = "1"):
    headers = {}
    if token is not None:
        headers = {"HTTP_X_TOROB_TOKEN": token, "HTTP_X_TOROB_TOKEN_VERSION": version}
    return APIClient().post(URL, body, format="json", **headers)


@pytest.fixture
def products(db):
    return [ProductFactory(title=f"P{i}", slug=f"p{i}", price=1000 * (i + 1), discount_percent=0, stock=i) for i in range(3)]


def test_rejects_missing_wrong_audience_and_expired_token(mp, signer):
    assert post(None, {"page": 1, "sort": "date_added_desc"}).status_code == 401
    assert post(signer(aud="other.ir"), {"page": 1, "sort": "date_added_desc"}).status_code == 401
    assert post(signer(exp_in=-5), {"page": 1, "sort": "date_added_desc"}).status_code == 401
    assert post(signer(), {"page": 1, "sort": "date_added_desc"}, version="2").status_code == 401


def test_bad_bodies_are_400(mp, signer):
    token = signer()
    assert post(token, {}).status_code == 400
    assert post(token, {"page": 1}).status_code == 400
    assert post(token, {"page": 0, "sort": "date_added_desc"}).status_code == 400
    assert post(token, {"page": 1, "sort": "nope"}).status_code == 400
    assert post(token, {"page_urls": []}).status_code == 400


def test_publishing_off_lists_nothing(mp, signer, products):
    data = post(signer(), {"page": 1, "sort": "date_added_desc"}).json()
    assert data["api_version"] == "torob_api_v3" and data["total"] == 0 and data["products"] == []


def test_publishing_on_lists_products_in_toman_without_cost(mp, signer, products):
    mp.publishing_enabled = True
    mp.include_out_of_stock = True
    mp.save()
    data = post(signer(), {"page": 1, "sort": "date_added_desc"}).json()
    assert data["total"] == 3 and data["max_pages"] == 1
    by_id = {p["page_unique"]: p for p in data["products"]}
    in_stock = by_id[str(products[2].pk)]
    assert in_stock["current_price"] == 3000 and in_stock["availability"] is True
    out = by_id[str(products[0].pk)]
    assert out["current_price"] == 0 and out["availability"] is False
    assert "cost_price" not in in_stock and "spec" in in_stock and "date_added" in in_stock


def test_cursor_pagination_and_lookups(mp, signer, products):
    mp.publishing_enabled = True
    mp.include_out_of_stock = True
    mp.save()
    first = post(signer(), {"sort": "product_id_desc"}).json()
    assert first["next_cursor"] is None and len(first["products"]) == 3
    assert [p["page_unique"] for p in first["products"]] == [str(p.pk) for p in reversed(products)]
    one = post(signer(), {"page_uniques": [str(products[1].pk), "missing"]}).json()
    assert [p["page_unique"] for p in one["products"]] == [str(products[1].pk)]
    by_url = post(signer(), {"page_urls": ["https://homeplusb.ir/product/p2/?utm_source=x"]}).json()
    assert by_url["total"] == 1


def test_inactive_product_is_excluded(mp, signer, products):
    mp.publishing_enabled = True
    mp.include_out_of_stock = True
    mp.save()
    Product.objects.filter(pk=products[0].pk).update(is_active=False)
    assert post(signer(), {"page_uniques": [str(products[0].pk)]}).json()["products"] == []


def test_admin_sync_deactivates_everything_while_publishing_off(mp, admin, products):
    mp.shop_api_token = "tok"
    mp.save()
    with patch("apps.marketplace.views.admin.set_products_active", return_value=3) as call:
        response = admin.post(f"/api/admin/marketplace/marketplaces/{mp.pk}/torob-sync/")
    assert response.status_code == 200
    assert call.call_args.kwargs == {"active": False}
    assert sorted(call.call_args.args[1]) == sorted(str(p.pk) for p in products)


def test_admin_sync_requires_token_and_reports_failure(mp, admin):
    assert admin.post(f"/api/admin/marketplace/marketplaces/{mp.pk}/torob-sync/").status_code == 400
    mp.shop_api_token = "tok"
    mp.save()
    with patch("apps.marketplace.views.admin.set_products_active", side_effect=TorobApiError("x")):
        assert admin.post(f"/api/admin/marketplace/marketplaces/{mp.pk}/torob-sync/").status_code == 502


def test_token_is_write_only(mp, admin):
    response = admin.patch(f"/api/admin/marketplace/marketplaces/{mp.pk}/", {"shop_api_token": "secret"}, format="json")
    assert "shop_api_token" not in response.json()["data"] and response.json()["data"]["has_shop_api_token"] is True


def test_hold_keeps_products_deactivated_only_when_hidden_and_published(mp, products) -> None:
    from apps.marketplace.services.torob_shop_api import enforce_hold

    mp.shop_api_token = "tok"
    with patch("apps.marketplace.services.torob_shop_api.set_products_active", return_value=3) as call:
        assert enforce_hold(mp) == 0  # not published yet: nothing to hold
        mp.publishing_enabled = True
        assert enforce_hold(mp) == 3 and call.call_args.kwargs == {"active": False}
        call.reset_mock()
        mp.products_visible = True
        assert enforce_hold(mp) == 0 and not call.called
