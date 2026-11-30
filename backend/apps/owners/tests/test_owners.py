import pytest
from django.db.models import ProtectedError

from apps.catalog.tests.factories import ProductFactory

BASE = "/api/admin/catalog/owners/"


@pytest.mark.django_db
def test_owner_crud_requires_permission(client, admin_client) -> None:
    assert client.get(BASE).status_code in (401, 403)
    created = admin_client.post(BASE, {"name": "شرکت نمونه", "mobile": "09121234567"}, format="json")
    assert created.status_code == 201, created.json()
    assert admin_client.post(BASE, {"name": "شرکت نمونه"}, format="json").status_code == 400
    assert admin_client.post(BASE, {"name": "ب", "mobile": "123"}, format="json").status_code == 400


@pytest.mark.django_db
def test_owner_with_products_cannot_be_deleted() -> None:
    product = ProductFactory()
    with pytest.raises(ProtectedError):
        product.owner.delete()
