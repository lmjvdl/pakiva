import pytest
from django.core.files.uploadedfile import SimpleUploadedFile
from rest_framework.test import APIClient

from apps.accounts.models import User
from apps.articles.models import Article, ArticleStatus
from apps.catalog.tests.factories import ProductFactory

GOOD = "export default function A() { return (<><h2>سرفصل</h2><p>متن آزمایشی</p></>); }"


@pytest.fixture
def admin(db) -> APIClient:
    client = APIClient()
    client.force_authenticate(User.objects.create_superuser(username="root", password="pw-123456"))
    return client


def create(admin, **extra):
    payload = {"title": "راهنمای خرید یخچال", "slug": "cup-guide", "source": GOOD, **extra}
    return admin.post("/api/admin/content/articles/", payload, format="json")


@pytest.mark.django_db
def test_create_compiles_tree_and_hides_source(admin) -> None:
    response = create(admin)
    assert response.status_code == 201, response.json()
    data = response.json()["data"]
    assert data["content"][0]["tag"] == "h2" and data["reading_minutes"] == 1 and data["status"] == "draft"
    assert Article.objects.get().author.username == "root"


@pytest.mark.django_db
def test_upload_jsx_file(admin) -> None:
    file = SimpleUploadedFile("a.jsx", GOOD.encode(), content_type="text/plain")
    response = admin.post("/api/admin/content/articles/", {"title": "t", "slug": "t", "source_file": file}, format="multipart")
    assert response.status_code == 201 and response.json()["data"]["source"] == GOOD


@pytest.mark.django_db
def test_bad_file_and_unsafe_source_rejected_with_specific_message(admin) -> None:
    exe = SimpleUploadedFile("a.exe", b"x", content_type="application/octet-stream")
    assert admin.post("/api/admin/content/articles/", {"title": "t", "slug": "t", "source_file": exe}, format="multipart").status_code == 400
    response = create(admin, source="<p onClick={x}>a</p>")
    assert response.status_code == 400 and "onClick" in response.json()["message"]
    assert Article.objects.count() == 0


@pytest.mark.django_db
def test_oversized_source_rejected(admin, settings) -> None:
    settings.ARTICLE_SOURCE_MAX_KB = 1
    assert create(admin, source="<p>" + "الف" * 1000 + "</p>").status_code == 400


@pytest.mark.django_db
def test_public_only_sees_published_and_never_source(admin) -> None:
    article_id = create(admin).json()["data"]["id"]
    client = APIClient()
    assert client.get("/api/content/articles/").json()["data"]["count"] == 0
    assert client.get("/api/content/articles/cup-guide/").status_code == 404
    admin.post(f"/api/admin/content/articles/{article_id}/publish/")
    listing = client.get("/api/content/articles/").json()["data"]
    assert listing["count"] == 1
    detail = client.get("/api/content/articles/cup-guide/")
    body = detail.content.decode()
    assert detail.status_code == 200 and "export default" not in body and '"source"' not in body
    assert detail.json()["data"]["content"][1]["tag"] == "p"
    admin.post(f"/api/admin/content/articles/{article_id}/unpublish/")
    assert client.get("/api/content/articles/").json()["data"]["count"] == 0


@pytest.mark.django_db
def test_update_source_recompiles_and_related_products(admin) -> None:
    article_id = create(admin).json()["data"]["id"]
    product = ProductFactory()
    response = admin.patch(
        f"/api/admin/content/articles/{article_id}/",
        {"source": "<p>یک متن بسیار کوتاه</p>", "related_products": [product.pk]}, format="json",
    )
    assert response.status_code == 200
    assert response.json()["data"]["content"][0]["tag"] == "p"
    assert Article.objects.get().related_products.count() == 1


@pytest.mark.django_db
def test_preview_validates_without_saving(admin) -> None:
    ok = admin.post("/api/admin/content/articles/preview/", {"source": GOOD}, format="json")
    assert ok.status_code == 200 and Article.objects.count() == 0
    assert admin.post("/api/admin/content/articles/preview/", {"source": "<script/>"}, format="json").status_code == 400


@pytest.mark.django_db
def test_admin_only() -> None:
    user = User.objects.create(username="u", mobile="09120000009")
    api = APIClient()
    api.force_authenticate(user)
    assert api.post("/api/admin/content/articles/", {"title": "t", "slug": "t", "source": GOOD}, format="json").status_code == 403
    assert APIClient().get("/api/admin/content/articles/").status_code in (401, 403)


@pytest.mark.django_db
def test_published_filtered_by_slugs_for_product_embed() -> None:
    p = ProductFactory(slug="embed-me")
    ProductFactory(slug="other")
    data = APIClient().get("/api/catalog/products/", {"slugs": "embed-me"}).json()["data"]
    assert [x["slug"] for x in data["results"]] == [p.slug]


@pytest.mark.django_db
def test_tag_filter_on_postgres(admin) -> None:
    from django.db import connection

    if connection.vendor != "postgresql":
        pytest.skip("JSON containment filter needs PostgreSQL")
    first = create(admin, tags=["یخچال", "راهنما"]).json()["data"]["id"]
    second = create(admin, slug="other", tags=["فریزر"]).json()["data"]["id"]
    for pk in (first, second):
        admin.post(f"/api/admin/content/articles/{pk}/publish/")
    found = APIClient().get("/api/content/articles/", {"tag": "یخچال"}).json()["data"]["results"]
    assert [a["slug"] for a in found] == ["cup-guide"]
