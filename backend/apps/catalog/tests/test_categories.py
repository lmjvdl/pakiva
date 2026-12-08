import pytest

from apps.catalog.models import Category
from apps.catalog.services.category import refresh_category_path
from apps.catalog.tests.factories import CategoryFactory, ProductFactory


@pytest.mark.django_db
def test_paths_and_depth_for_nested_tree() -> None:
    root = CategoryFactory()
    child = CategoryFactory(parent=root)
    grandchild = CategoryFactory(parent=child)
    assert (root.depth, child.depth, grandchild.depth) == (0, 1, 2)
    assert grandchild.path == f"/{root.pk}/{child.pk}/{grandchild.pk}/"


@pytest.mark.django_db
def test_moving_category_updates_descendants() -> None:
    a, b = CategoryFactory(), CategoryFactory()
    child = CategoryFactory(parent=a)
    grandchild = CategoryFactory(parent=child)
    child.parent = b
    child.save()
    refresh_category_path(child)
    grandchild.refresh_from_db()
    assert grandchild.path.startswith(b.path)
    assert grandchild.depth == 2


@pytest.mark.django_db
def test_public_tree_nested_and_hides_inactive(client) -> None:
    root = CategoryFactory()
    CategoryFactory(parent=root)
    CategoryFactory(parent=root, is_active=False)
    tree = client.get("/api/catalog/categories/").json()["data"]
    assert len(tree) == 1 and len(tree[0]["children"]) == 1


@pytest.mark.django_db
def test_admin_creates_deep_tree_and_rejects_cycle(admin_client) -> None:
    root = admin_client.post("/api/admin/catalog/categories/", {"name": "الف", "slug": "alef"}, format="json").json()["data"]
    child = admin_client.post("/api/admin/catalog/categories/", {"name": "ب", "slug": "be", "parent": root["id"]}, format="json").json()["data"]
    assert child["depth"] == 1
    response = admin_client.patch(f"/api/admin/catalog/categories/{root['id']}/", {"parent": child["id"]}, format="json")
    assert response.status_code == 400
    assert Category.objects.count() == 2


@pytest.mark.django_db
def test_admin_toggles_category_active_and_tree_reports_it(admin_client) -> None:
    category = CategoryFactory()
    response = admin_client.patch(f"/api/admin/catalog/categories/{category.pk}/", {"is_active": False}, format="json")
    assert response.status_code == 200
    tree = admin_client.get("/api/admin/catalog/categories/tree/").json()["data"]
    assert tree[0]["is_active"] is False


@pytest.mark.django_db
def test_delete_is_refused_with_children_or_products(admin_client) -> None:
    parent = CategoryFactory()
    child = CategoryFactory(parent=parent)
    ProductFactory(category=child)
    assert admin_client.delete(f"/api/admin/catalog/categories/{parent.pk}/").status_code == 400
    assert admin_client.delete(f"/api/admin/catalog/categories/{child.pk}/").status_code == 400
    assert Category.objects.count() == 2


@pytest.mark.django_db
def test_delete_empty_leaf_category(admin_client) -> None:
    leaf = CategoryFactory()
    assert admin_client.delete(f"/api/admin/catalog/categories/{leaf.pk}/").status_code == 200
    assert not Category.objects.filter(pk=leaf.pk).exists()
