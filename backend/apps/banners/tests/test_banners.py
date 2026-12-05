from datetime import timedelta

import pytest
from django.utils import timezone
from rest_framework.test import APIClient

from apps.accounts.models import User
from apps.banners.models import Banner


@pytest.fixture
def admin(db) -> APIClient:
    client = APIClient()
    client.force_authenticate(User.objects.create_superuser(username="root", password="pw-123456"))
    return client


@pytest.mark.django_db
def test_public_only_live_banners_in_order() -> None:
    now = timezone.now()
    Banner.objects.create(title="b", sort_order=2)
    Banner.objects.create(title="a", sort_order=1)
    Banner.objects.create(title="off", is_active=False)
    Banner.objects.create(title="future", starts_at=now + timedelta(days=1))
    Banner.objects.create(title="expired", ends_at=now - timedelta(days=1))
    titles = [b["title"] for b in APIClient().get("/api/content/banners/").json()["data"]]
    assert titles == ["a", "b"]


@pytest.mark.django_db
def test_admin_crud_and_href_validation(admin) -> None:
    created = admin.post("/api/admin/content/banners/", {"title": "t", "href": "/amazing"}, format="json")
    assert created.status_code == 201
    assert admin.post("/api/admin/content/banners/", {"title": "t", "href": "javascript:alert(1)"}, format="json").status_code == 400
    assert admin.post("/api/admin/content/banners/", {"title": "t", "href": "//evil.example"}, format="json").status_code == 400
    assert APIClient().post("/api/admin/content/banners/", {"title": "t"}, format="json").status_code in (401, 403)


@pytest.mark.django_db
def test_admin_users_list_and_deactivate(admin) -> None:
    target = User.objects.create(username="09125550000", mobile="09125550000")
    listing = admin.get("/api/admin/users/", {"search": "0912555"}).json()["data"]
    assert listing["count"] == 1
    response = admin.patch(f"/api/admin/users/{target.pk}/", {"is_active": False, "mobile": "09999999999"}, format="json")
    target.refresh_from_db()
    assert response.status_code == 200 and target.is_active is False and target.mobile == "09125550000"


@pytest.mark.django_db
def test_home_sections_public_rows_and_admin_crud(admin) -> None:
    from apps.banners.models import HomeSection
    from apps.catalog.tests.factories import CategoryFactory, ProductFactory

    category = CategoryFactory(name="لیوان")
    empty = CategoryFactory(name="خالی")
    ProductFactory(title="p", category=category)
    HomeSection.objects.create(category=category, sort_order=1)
    HomeSection.objects.create(category=empty, sort_order=2)
    HomeSection.objects.create(category=category, title="off", is_active=False)
    rows = APIClient().get("/api/content/home-sections/").json()["data"]
    assert [r["title"] for r in rows] == ["لیوان"]
    assert rows[0]["products"][0]["title"] == "p"
    assert "cost_price" not in rows[0]["products"][0]
    assert admin.post("/api/admin/content/home-sections/", {"category": category.pk, "limit": 99}, format="json").status_code == 400
    assert admin.post("/api/admin/content/home-sections/", {"category": category.pk, "limit": 8}, format="json").status_code == 201
    assert APIClient().post("/api/admin/content/home-sections/", {"category": category.pk}, format="json").status_code in (401, 403)


@pytest.mark.django_db
def test_admin_delete_returns_an_envelope_with_a_message(admin) -> None:
    banner = Banner.objects.create(title="gone")
    response = admin.delete(f"/api/admin/content/banners/{banner.pk}/")
    assert response.status_code == 200
    body = response.json()
    assert body["success"] is True and body["message"]
    assert not Banner.objects.filter(pk=banner.pk).exists()
