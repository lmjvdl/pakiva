import pytest
from rest_framework.test import APIClient

from apps.accounts.models import User
from apps.catalog.tests.factories import ProductFactory
from apps.orders.tests.conftest import *  # noqa: F401,F403


def body(response) -> dict:
    return response.json()


@pytest.mark.django_db
def test_requires_auth() -> None:
    assert APIClient().get("/api/cart/").status_code in (401, 403)


@pytest.mark.django_db
def test_add_and_totals(api, product) -> None:
    data = body(api.post("/api/cart/items/", {"product_id": product.pk, "quantity": 2}, format="json"))
    assert data["message"]
    cart = data["data"]
    assert cart["items_total"] == 80_000 * 2 and cart["insurance_total"] == 4_000 and cart["total"] == 164_000
    assert cart["weight_grams"] == 1000 and cart["items_count"] == 2
    assert (cart["length_cm"], cart["width_cm"], cart["height_cm"]) == (30, 20, 20)


@pytest.mark.django_db
def test_add_accumulates_and_respects_stock(api, product) -> None:
    api.post("/api/cart/items/", {"product_id": product.pk, "quantity": 6}, format="json")
    response = api.post("/api/cart/items/", {"product_id": product.pk, "quantity": 6}, format="json")
    assert response.status_code == 400 and body(response)["message"]


@pytest.mark.django_db
def test_update_and_remove(api, product) -> None:
    api.post("/api/cart/items/", {"product_id": product.pk, "quantity": 2}, format="json")
    assert body(api.patch(f"/api/cart/items/{product.pk}/", {"quantity": 5}, format="json"))["data"]["items_count"] == 5
    assert body(api.delete(f"/api/cart/items/{product.pk}/"))["data"]["items"] == []


@pytest.mark.django_db
def test_unknown_product_404(api) -> None:
    assert api.post("/api/cart/items/", {"product_id": 99999, "quantity": 1}, format="json").status_code == 404


@pytest.mark.django_db
def test_guest_preview_and_merge(api, product) -> None:
    other = ProductFactory(stock=0)
    payload = {"items": [{"product_id": product.pk, "quantity": 3}, {"product_id": other.pk, "quantity": 1}]}
    preview = body(APIClient().post("/api/cart/guest-preview/", payload, format="json"))["data"]
    assert preview["items_count"] == 3
    merged = body(api.post("/api/cart/merge/", payload, format="json"))["data"]
    assert [i["product_id"] for i in merged["items"]] == [product.pk]


@pytest.mark.django_db
def test_cost_price_not_in_cart(api, product) -> None:
    api.post("/api/cart/items/", {"product_id": product.pk, "quantity": 1}, format="json")
    assert "cost_price" not in api.get("/api/cart/").content.decode()
