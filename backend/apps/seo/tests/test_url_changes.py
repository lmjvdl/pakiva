import pytest
from rest_framework.test import APIClient

from apps.catalog.tests.factories import ProductFactory

URL = "/api/seo/url-changes/"


def _changes() -> dict:
    return APIClient().get(URL).json()["data"]


@pytest.mark.django_db
def test_renamed_product_redirects_old_path_to_current() -> None:
    product = ProductFactory(slug="old-fridge")
    product.slug = "new-fridge"
    product.save()
    assert _changes()["redirects"] == {"/product/old-fridge": "/product/new-fridge"}


@pytest.mark.django_db
def test_chained_renames_point_to_latest_slug() -> None:
    product = ProductFactory(slug="a")
    for slug in ("b", "c"):
        product.slug = slug
        product.save()
    assert _changes()["redirects"] == {"/product/a": "/product/c", "/product/b": "/product/c"}


@pytest.mark.django_db
def test_slug_reused_again_stops_redirecting() -> None:
    product = ProductFactory(slug="a")
    product.slug = "b"
    product.save()
    product.slug = "a"
    product.save()
    assert _changes()["redirects"] == {"/product/b": "/product/a"}


@pytest.mark.django_db
def test_deleted_product_paths_are_gone() -> None:
    product = ProductFactory(slug="first")
    product.slug = "second"
    product.save()
    product.delete()
    data = _changes()
    assert data["redirects"] == {}
    assert data["gone"] == ["/product/first", "/product/second"]


@pytest.mark.django_db
def test_hidden_product_old_slug_is_neither_redirected_nor_gone() -> None:
    product = ProductFactory(slug="x")
    product.slug, product.is_active = "y", False
    product.save()
    assert _changes() == {"redirects": {}, "gone": []}


@pytest.mark.django_db
def test_category_brand_and_article_use_their_own_paths(product) -> None:
    category, brand = product.category, product.brand
    old_category, old_brand = category.slug, brand.slug
    category.slug, brand.slug = "cat-new", "brand-new"
    category.save()
    brand.save()
    redirects = _changes()["redirects"]
    assert redirects[f"/category/{old_category}"] == "/category/cat-new"
    assert redirects[f"/brand/{old_brand}"] == "/brand/brand-new"
