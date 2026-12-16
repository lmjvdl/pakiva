import io

import pytest
from django.core.files.uploadedfile import SimpleUploadedFile
from PIL import Image

from apps.catalog.models import ProductImage
from apps.catalog.tests.factories import ProductFactory

BASE = "/api/admin/catalog/"


def make_image(name: str, fmt: str) -> SimpleUploadedFile:
    buffer = io.BytesIO()
    Image.new("RGB", (40, 30), "white").save(buffer, fmt)
    return SimpleUploadedFile(name, buffer.getvalue(), content_type=f"image/{fmt.lower()}")


@pytest.mark.django_db
@pytest.mark.parametrize(("name", "fmt"), [("a.jpg", "JPEG"), ("b.png", "PNG"), ("c.webp", "WEBP")])
def test_upload_accepts_common_formats_and_returns_media_path(admin_client, settings, tmp_path, name, fmt) -> None:
    settings.MEDIA_ROOT = tmp_path
    product = ProductFactory()
    response = admin_client.post(BASE + f"products/{product.pk}/images/", {"image": make_image(name, fmt)}, format="multipart")
    assert response.status_code == 201, response.json()
    assert response.json()["data"]["image"].startswith("/media/products/")
    assert any(tmp_path.rglob(name.split(".")[0] + "*"))


@pytest.mark.django_db
def test_upload_rejects_non_image_content(admin_client, settings, tmp_path) -> None:
    settings.MEDIA_ROOT = tmp_path
    product = ProductFactory()
    fake = SimpleUploadedFile("evil.jpg", b"not an image", content_type="image/jpeg")
    response = admin_client.post(BASE + f"products/{product.pk}/images/", {"image": fake}, format="multipart")
    assert response.status_code == 400
    assert ProductImage.objects.count() == 0


@pytest.mark.django_db
def test_public_product_exposes_uploaded_image_and_delete_removes_it(admin_client, client, settings, tmp_path) -> None:
    settings.MEDIA_ROOT = tmp_path
    product = ProductFactory()
    uploaded = admin_client.post(BASE + f"products/{product.pk}/images/", {"image": make_image("a.jpg", "JPEG")}, format="multipart")
    image_id = uploaded.json()["data"]["id"]
    public = client.get(f"/api/catalog/products/{product.slug}/").json()["data"]
    assert public["images"][0]["image"].endswith(uploaded.json()["data"]["image"])
    assert admin_client.delete(BASE + f"products/{product.pk}/images/{image_id}/").status_code in (200, 204)
    assert ProductImage.objects.count() == 0


@pytest.mark.django_db
def test_image_kind_defaults_to_journal_and_journal_images_lead(admin_client, client, settings, tmp_path) -> None:
    settings.MEDIA_ROOT = tmp_path
    product = ProductFactory()
    store = admin_client.post(BASE + f"products/{product.pk}/images/", {"image": make_image("s.jpg", "JPEG"), "kind": "store"}, format="multipart")
    journal = admin_client.post(BASE + f"products/{product.pk}/images/", {"image": make_image("j.jpg", "JPEG")}, format="multipart")
    assert store.json()["data"]["kind"] == "store" and journal.json()["data"]["kind"] == "journal"
    kinds = [item["kind"] for item in client.get(f"/api/catalog/products/{product.slug}/").json()["data"]["images"]]
    assert kinds == ["journal", "store"]


@pytest.mark.django_db
def test_unknown_image_kind_is_rejected(admin_client, settings, tmp_path) -> None:
    settings.MEDIA_ROOT = tmp_path
    product = ProductFactory()
    response = admin_client.post(BASE + f"products/{product.pk}/images/", {"image": make_image("a.jpg", "JPEG"), "kind": "other"}, format="multipart")
    assert response.status_code == 400


@pytest.mark.django_db
def test_set_cover_moves_a_journal_image_first_and_rejects_store_images(admin_client, client, settings, tmp_path) -> None:
    settings.MEDIA_ROOT = tmp_path
    product = ProductFactory()
    post = lambda name, **extra: admin_client.post(BASE + f"products/{product.pk}/images/", {"image": make_image(name, "JPEG"), **extra}, format="multipart").json()["data"]  # noqa: E731
    first, second = post("a.jpg"), post("b.jpg")
    store = post("s.jpg", kind="store")
    response = admin_client.post(BASE + f"products/{product.pk}/images/{second['id']}/cover/")
    assert response.status_code == 200
    ids = [item["id"] for item in client.get(f"/api/catalog/products/{product.slug}/").json()["data"]["images"]]
    assert ids == [second["id"], first["id"], store["id"]]
    assert admin_client.post(BASE + f"products/{product.pk}/images/{store['id']}/cover/").status_code == 404
