import pytest
from rest_framework.test import APIClient

from apps.articles.models import Article, ArticleStatus
from apps.catalog.tests.factories import ProductFactory


@pytest.mark.django_db
def test_sitemap_lists_only_public_pages_with_dates() -> None:
    visible = ProductFactory(slug="visible")
    ProductFactory(slug="hidden", is_active=False)
    Article.objects.create(slug="live", title="t", status=ArticleStatus.PUBLISHED)
    Article.objects.create(slug="draft", title="t", status=ArticleStatus.DRAFT)
    data = APIClient().get("/api/seo/sitemap/").json()["data"]
    assert [p["slug"] for p in data["products"]] == ["visible"]
    assert data["products"][0]["updated_at"]
    assert [a["slug"] for a in data["articles"]] == ["live"]
    assert visible.category.slug in [c["slug"] for c in data["categories"]]
    assert visible.brand.slug in [b["slug"] for b in data["brands"]]


@pytest.mark.django_db
def test_sitemap_never_exposes_prices() -> None:
    ProductFactory(slug="visible")
    body = APIClient().get("/api/seo/sitemap/").content.decode()
    assert "price" not in body
