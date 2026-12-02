import io

import pytest
from django.core.files.uploadedfile import SimpleUploadedFile
from PIL import Image

from apps.brands.models import Brand

BASE = "/api/admin/catalog/brands/"
REAL_BRANDS = ["بوش", "فیلیپس", "پاناسونیک", "وی جی آر", "شیگلم", "انزو", "کاخلر", "ارشیا", "ساتیا", "پارس خزر", "سپاهان جارو", "مباشی", "دلونگی", "نوا"]


def png(name: str = "logo.png") -> SimpleUploadedFile:
    buffer = io.BytesIO()
    Image.new("RGBA", (64, 64), "white").save(buffer, "PNG")
    return SimpleUploadedFile(name, buffer.getvalue(), content_type="image/png")


@pytest.mark.django_db
def test_real_brand_list_is_loaded_in_order() -> None:
    names = list(Brand.objects.filter(is_active=True).values_list("name", flat=True))
    assert names == REAL_BRANDS


@pytest.mark.django_db
def test_admin_can_upload_and_replace_a_brand_logo(admin_client, client, settings, tmp_path) -> None:
    settings.MEDIA_ROOT = tmp_path
    brand = Brand.objects.get(name="بوش")
    created = admin_client.patch(f"{BASE}{brand.pk}/", {"icon": png()}, format="multipart")
    assert created.status_code == 200, created.json()
    assert created.json()["data"]["icon"].endswith(".webp")
    public = {b["slug"]: b for b in client.get("/api/catalog/brands/").json()["data"]}
    assert public[brand.slug]["icon"]


@pytest.mark.django_db
def test_admin_can_create_brand_with_logo(admin_client, settings, tmp_path) -> None:
    settings.MEDIA_ROOT = tmp_path
    response = admin_client.post(BASE, {"name": "برند تازه", "slug": "new-brand", "icon": png()}, format="multipart")
    assert response.status_code == 201 and response.json()["data"]["icon"]


@pytest.mark.django_db
def test_non_image_logo_is_rejected(admin_client, settings, tmp_path) -> None:
    settings.MEDIA_ROOT = tmp_path
    fake = SimpleUploadedFile("x.png", b"not an image", content_type="image/png")
    assert admin_client.post(BASE, {"name": "بد", "slug": "bad", "icon": fake}, format="multipart").status_code == 400
