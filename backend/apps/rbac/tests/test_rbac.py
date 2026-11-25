import pytest
from rest_framework.test import APIClient

from apps.accounts.codenames import USER_VIEW
from apps.accounts.models import User
from apps.permissions.models import Permission
from apps.permissions.services.sync import sync_permissions
from apps.rbac.models import Role, UserRole
from apps.rbac.services.access import user_has_permission


@pytest.fixture
def staff(db) -> User:
    sync_permissions()
    user = User.objects.create_user(username="sup", password="pw-123456")
    role = Role.objects.create(slug="support", title="پشتیبانی")
    role.permissions.add(Permission.objects.get(codename=USER_VIEW))
    UserRole.objects.create(user=user, role=role)
    return user


@pytest.mark.django_db
def test_sync_creates_declared_permissions() -> None:
    sync_permissions()
    assert Permission.objects.filter(codename=USER_VIEW).exists()


@pytest.mark.django_db
def test_role_grants_permission(staff) -> None:
    assert user_has_permission(staff, USER_VIEW)
    assert not user_has_permission(staff, "accounts.user.manage")


@pytest.mark.django_db
def test_superuser_has_everything() -> None:
    root = User.objects.create_superuser(username="r", password="pw-123456")
    assert user_has_permission(root, "anything.at.all")


@pytest.mark.django_db
def test_role_api_requires_permission(staff) -> None:
    api = APIClient()
    api.force_authenticate(staff)
    assert api.get("/api/admin/rbac/roles/").status_code == 403


@pytest.mark.django_db
def test_superuser_manages_roles() -> None:
    sync_permissions()
    root = User.objects.create_superuser(username="r", password="pw-123456")
    api = APIClient()
    api.force_authenticate(root)
    response = api.post("/api/admin/rbac/roles/", {"slug": "editor", "title": "ویرایشگر", "permissions": [USER_VIEW]}, format="json")
    assert response.status_code == 201
    assert api.get("/api/admin/rbac/roles/").status_code == 200
