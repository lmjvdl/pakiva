import pytest
from django.core.cache import cache
from rest_framework.test import APIClient

from apps.catalog.models import AttributeKind, ProductAttributeValue, ProductImage
from apps.catalog.selectors.categories import TREE_CACHE_KEY
from apps.catalog.tests.factories import AttributeFactory, CategoryFactory, ProductFactory


@pytest.mark.django_db
def test_product_list_query_count_does_not_grow_with_rows(django_assert_max_num_queries) -> None:
    for _ in range(25):
        product = ProductFactory()
        ProductImage.objects.create(product=product, image="products/a.jpg")
    with django_assert_max_num_queries(6):
        response = APIClient().get("/api/catalog/products/", {"page_size": 25})
    assert response.status_code == 200 and len(response.json()["data"]["results"]) == 25


@pytest.mark.django_db
def test_product_detail_query_count(django_assert_max_num_queries) -> None:
    product = ProductFactory()
    for kind in (AttributeKind.NUMBER, AttributeKind.TEXT, AttributeKind.BOOLEAN):
        attribute = AttributeFactory(kind=kind)
        ProductAttributeValue.objects.create(product=product, attribute=attribute, value_number=1, value_text="x", value_bool=True)
    with django_assert_max_num_queries(12):
        assert APIClient().get(f"/api/catalog/products/{product.slug}/").status_code == 200


@pytest.mark.django_db
def test_category_tree_is_cached_and_invalidated(django_assert_num_queries) -> None:
    root = CategoryFactory()
    client = APIClient()
    assert len(client.get("/api/catalog/categories/").json()["data"]) == 1
    assert cache.get(TREE_CACHE_KEY) is not None
    with django_assert_num_queries(0):
        client.get("/api/catalog/categories/")
    CategoryFactory(parent=root)
    tree = client.get("/api/catalog/categories/").json()["data"]
    assert len(tree[0]["children"]) == 1
    root.is_active = False
    root.save()
    assert client.get("/api/catalog/categories/").json()["data"] == []
