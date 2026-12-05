import pytest
from rest_framework.test import APIClient

from apps.catalog.models import Color, Product, ProductVariant
from apps.catalog.tests.factories import BrandFactory, CategoryFactory, OwnerFactory, ProductFactory


def payload(**extra) -> dict:
    return {
        "title": "یخچال", "slug": "fridge", "sku": "F-1", "brand": BrandFactory().pk, "category": CategoryFactory().pk,
        "owner": OwnerFactory().pk, "price": 1_000_000, "stock": 99, "length_cm": 30, "width_cm": 20, "height_cm": 10, **extra,
    }


@pytest.fixture
def red(db) -> Color:
    return Color.objects.create(name="قرمز تست", hex_code="#FF0000")


@pytest.fixture
def blue(db) -> Color:
    return Color.objects.create(name="آبی تست", hex_code="#0000FF")


@pytest.mark.django_db
def test_palette_is_seeded() -> None:
    assert Color.objects.filter(name__in=["سفید", "مشکی", "طلایی"]).count() == 3


@pytest.mark.django_db
def test_admin_color_crud_and_protected_delete(admin_client, red) -> None:
    created = admin_client.post("/api/admin/catalog/colors/", {"name": "سبز تست", "hex_code": "#00FF00"}, format="json")
    assert created.status_code == 201
    assert admin_client.post("/api/admin/catalog/colors/", {"name": "بد", "hex_code": "red"}, format="json").status_code == 400
    ProductVariant.objects.create(product=ProductFactory(), color=red, stock=1)
    blocked = admin_client.delete(f"/api/admin/catalog/colors/{red.pk}/")
    assert blocked.status_code == 400 and blocked.json()["message"]
    assert admin_client.delete(f"/api/admin/catalog/colors/{created.json()['data']['id']}/").json()["success"] is True


@pytest.mark.django_db
def test_variants_set_product_stock_to_their_sum(admin_client, red, blue) -> None:
    data = payload(variants=[{"color": red.pk, "stock": 3}, {"color": blue.pk, "stock": 4}])
    response = admin_client.post("/api/admin/catalog/products/", data, format="json")
    assert response.status_code == 201, response.json()
    body = response.json()["data"]
    assert body["stock"] == 7 and [v["stock"] for v in body["variants"]] == [3, 4]
    assert body["variants"][0]["color_name"] == "قرمز تست"

    # a stray stock on update never overrides the derived total
    updated = admin_client.patch(f"/api/admin/catalog/products/{body['id']}/", {"stock": 500}, format="json")
    assert updated.json()["data"]["stock"] == 7


@pytest.mark.django_db
def test_variant_update_keeps_ids_and_removes_missing(admin_client, red, blue) -> None:
    product = admin_client.post("/api/admin/catalog/products/", payload(variants=[{"color": red.pk, "stock": 3}, {"color": blue.pk, "stock": 4}]), format="json").json()["data"]
    red_id = product["variants"][0]["id"]
    updated = admin_client.patch(f"/api/admin/catalog/products/{product['id']}/", {"variants": [{"color": red.pk, "stock": 9}]}, format="json").json()["data"]
    assert updated["stock"] == 9 and updated["variants"][0]["id"] == red_id and len(updated["variants"]) == 1


@pytest.mark.django_db
def test_duplicate_colors_rejected(admin_client, red) -> None:
    response = admin_client.post("/api/admin/catalog/products/", payload(variants=[{"color": red.pk, "stock": 1}, {"color": red.pk, "stock": 2}]), format="json")
    assert response.status_code == 400


@pytest.mark.django_db
def test_inactive_color_cannot_be_assigned(admin_client, red) -> None:
    Color.objects.filter(pk=red.pk).update(is_active=False)
    assert admin_client.post("/api/admin/catalog/products/", payload(variants=[{"color": red.pk, "stock": 1}]), format="json").status_code == 400


@pytest.mark.django_db
def test_public_detail_lists_variants_and_card_lists_in_stock_colors(admin_client, red, blue) -> None:
    admin_client.post("/api/admin/catalog/products/", payload(variants=[{"color": red.pk, "stock": 3}, {"color": blue.pk, "stock": 0}]), format="json")
    detail = APIClient().get("/api/catalog/products/fridge/").json()["data"]
    assert [(v["name"], v["in_stock"]) for v in detail["variants"]] == [("قرمز تست", True), ("آبی تست", False)]
    listing = APIClient().get("/api/catalog/products/").json()["data"]["results"][0]
    assert listing["colors"] == [{"name": "قرمز تست", "hex_code": "#FF0000"}]


@pytest.mark.django_db
def test_color_filter(client, red, blue) -> None:
    with_red, with_blue = ProductFactory(), ProductFactory()
    ProductVariant.objects.create(product=with_red, color=red, stock=2)
    ProductVariant.objects.create(product=with_blue, color=blue, stock=0)
    Product.objects.filter(pk=with_red.pk).update(stock=2)
    ids = lambda color: [p["id"] for p in client.get(f"/api/catalog/products/?color={color}").json()["data"]["results"]]  # noqa: E731
    assert ids(red.pk) == [with_red.pk] and ids(blue.pk) == []
