import pytest
from rest_framework.test import APIClient

from apps.accounts.models import User
from apps.catalog.models import AttributeKind
from apps.catalog.tests.factories import AttributeFactory, BrandFactory, CategoryFactory, OwnerFactory, ProductFactory

BASE = "/api/admin/catalog/"


@pytest.mark.django_db
def test_admin_requires_permission(client) -> None:
    assert client.get(BASE + "products/").status_code in (401, 403)
    user = User.objects.create_user(username="u", password="pw-123456")
    api = APIClient()
    api.force_authenticate(user)
    assert api.get(BASE + "products/").status_code == 403


@pytest.mark.django_db
def test_create_product_with_attributes_and_cost(admin_client) -> None:
    color = AttributeFactory(kind=AttributeKind.BOOLEAN)
    payload = {
        "title": "یخچال", "slug": "glass", "sku": "G1", "brand": BrandFactory().pk, "category": CategoryFactory().pk, "owner": OwnerFactory().pk,
        "price": 200_000, "cost_price": 120_000, "discount_percent": 10, "insurance_cost": 5000, "stock": 3,
        "length_cm": 30, "width_cm": 20, "height_cm": 10,
        "attributes": [{"attribute": color.pk, "value_bool": True}],
    }
    response = admin_client.post(BASE + "products/", payload, format="json")
    assert response.status_code == 201, response.json()
    data = response.json()["data"]
    assert data["final_price"] == 180_000 and data["unit_profit"] == 60_000 and data["cost_price"] == 120_000
    assert len(data["attribute_values"]) == 1


@pytest.mark.django_db
def test_attribute_value_must_match_kind(admin_client) -> None:
    attr = AttributeFactory(kind=AttributeKind.NUMBER)
    payload = {
        "title": "x", "slug": "x", "sku": "X", "brand": BrandFactory().pk, "category": CategoryFactory().pk,
        "price": 1, "attributes": [{"attribute": attr.pk, "value_text": "abc"}],
    }
    assert admin_client.post(BASE + "products/", payload, format="json").status_code == 400


@pytest.mark.django_db
def test_product_requires_an_owner(admin_client) -> None:
    payload = {"title": "x", "slug": "x", "sku": "X1", "brand": BrandFactory().pk, "category": CategoryFactory().pk, "price": 1_000}
    response = admin_client.post(BASE + "products/", payload, format="json")
    assert response.status_code == 400 and "owner" in response.json()["errors"]


@pytest.mark.django_db
def test_invalid_discount_rejected(admin_client) -> None:
    payload = {"title": "x", "slug": "x", "sku": "X", "brand": BrandFactory().pk, "category": CategoryFactory().pk, "price": 1, "discount_percent": 150}
    assert admin_client.post(BASE + "products/", payload, format="json").status_code == 400


@pytest.mark.django_db
def test_attribute_with_options_crud(admin_client) -> None:
    response = admin_client.post(
        BASE + "attributes/", {"name": "رنگ", "slug": "rang", "kind": "choice", "options": [{"value": "آبی"}, {"value": "سبز"}]}, format="json"
    )
    assert response.status_code == 201 and len(response.json()["data"]["options"]) == 2


@pytest.mark.django_db
def test_brand_admin_and_public(admin_client, client) -> None:
    assert admin_client.post(BASE + "brands/", {"name": "نوین", "slug": "novin"}, format="json").status_code == 201
    assert "novin" in [b["slug"] for b in client.get("/api/catalog/brands/").json()["data"]]


@pytest.mark.django_db
def test_product_requires_brand_fk_protect(admin_client) -> None:
    product = ProductFactory()
    from django.db.models import ProtectedError
    with pytest.raises(ProtectedError):
        product.brand.delete()


@pytest.mark.django_db
@pytest.mark.parametrize("missing", ["length_cm", "width_cm", "height_cm"])
def test_product_dimensions_are_required_and_positive(admin_client, missing) -> None:
    base = {
        "title": "x", "slug": "x", "sku": "X", "brand": BrandFactory().pk, "category": CategoryFactory().pk, "owner": OwnerFactory().pk,
        "price": 1, "cost_price": 1, "stock": 1, "length_cm": 30, "width_cm": 20, "height_cm": 10,
    }
    base.pop(missing)
    assert admin_client.post(BASE + "products/", base, format="json").json()["errors"][missing]
    assert admin_client.post(BASE + "products/", {**base, missing: 0}, format="json").json()["errors"][missing]


@pytest.mark.django_db
@pytest.mark.parametrize("field", ["price", "cost_price"])
def test_price_can_be_patched_alone_from_the_list(admin_client, field) -> None:
    product = ProductFactory(price=200_000, cost_price=120_000, discount_percent=10)
    response = admin_client.patch(f"{BASE}products/{product.pk}/", {field: 150_000}, format="json")
    assert response.status_code == 200, response.json()
    product.refresh_from_db()
    assert getattr(product, field) == 150_000
    assert (product.price, product.cost_price) == ((150_000, 120_000) if field == "price" else (200_000, 150_000))
    row = admin_client.get(f"{BASE}products/{product.pk}/").json()["data"]
    assert row["unit_profit"] == row["final_price"] - row["cost_price"]


@pytest.mark.django_db
def test_editing_an_attribute_keeps_the_options_products_use(admin_client) -> None:
    from apps.catalog.models import AttributeDefinition, ProductAttributeValue
    from apps.catalog.tests.factories import ProductFactory

    created = admin_client.post(BASE + "attributes/", {"name": "رنگ", "slug": "rang", "kind": "choice", "options": [{"value": "آبی"}, {"value": "سبز"}]}, format="json")
    attribute = AttributeDefinition.objects.get(pk=created.json()["data"]["id"])
    blue = attribute.options.get(value="آبی")
    ProductAttributeValue.objects.create(product=ProductFactory(), attribute=attribute, option=blue)
    url = f"{BASE}attributes/{attribute.pk}/"
    renamed = admin_client.patch(url, {"name": "رنگ بدنه", "options": [{"value": "آبی"}, {"value": "زرد"}]}, format="json")
    assert renamed.status_code == 200 and attribute.options.get(value="آبی").pk == blue.pk
    assert set(attribute.options.values_list("value", flat=True)) == {"آبی", "زرد"}
    refused = admin_client.patch(url, {"options": [{"value": "زرد"}]}, format="json")
    assert refused.status_code == 400 and "options" in refused.json()["errors"]


@pytest.mark.django_db
def test_single_field_edits_keep_everything_else(admin_client) -> None:
    from apps.catalog.tests.factories import ProductFactory

    product = ProductFactory(warranty_info="گارانتی ۱۲ ماهه")
    url = f"{BASE}products/{product.pk}/"
    assert admin_client.patch(url, {"is_active": False}, format="json").json()["data"]["is_active"] is False
    data = admin_client.patch(url, {"brand": None, "warranty_info": "بدون گارانتی"}, format="json").json()["data"]
    assert data["brand"] is None and data["warranty_info"] == "" and data["is_active"] is False and data["stock"] == 10
