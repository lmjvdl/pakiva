from datetime import timedelta

import pytest
from django.utils import timezone
from rest_framework.test import APIClient

from apps.accounts.models import User
from apps.auditlog.models import AdminAction
from apps.auditlog.services.record import prune_old

URL = "/api/admin/audit/actions/"


@pytest.fixture
def root(db) -> User:
    return User.objects.create_superuser(username="root", password="pw-123456")


@pytest.fixture
def admin(root: User) -> APIClient:
    client = APIClient()
    client.force_authenticate(root)
    return client


@pytest.mark.django_db
def test_admin_write_is_recorded_without_body(admin: APIClient, root: User) -> None:
    admin.post("/api/admin/catalog/colors/", {"name": "قرمز-تست", "hex": "#ff0000"}, format="json")
    action = AdminAction.objects.get()
    assert action.user == root and action.user_label == "root"
    assert action.method == "POST" and action.path == "/api/admin/catalog/colors/"
    assert "قرمز" not in str(action.__dict__)


@pytest.mark.django_db
def test_reads_and_storefront_writes_are_not_recorded(admin: APIClient) -> None:
    admin.get(URL)
    admin.post("/api/accounts/token/logout/", {"refresh": "x"})
    assert not AdminAction.objects.exists()


@pytest.mark.django_db
def test_failed_admin_login_is_recorded_anonymously() -> None:
    APIClient().post("/api/admin/auth/login/", {"username": "root", "password": "bad"})
    action = AdminAction.objects.get()
    assert action.user is None and action.status_code == 401


@pytest.mark.django_db
def test_list_requires_permission(root: User) -> None:
    staff = APIClient()
    staff.force_authenticate(User.objects.create_user(username="staff", password="pw-123456", is_staff=True))
    assert staff.get(URL).status_code == 403
    superuser = APIClient()
    superuser.force_authenticate(root)
    assert superuser.get(URL).status_code == 200


@pytest.mark.django_db
def test_prune_drops_rows_older_than_retention(settings) -> None:
    settings.AUDIT_LOG_RETENTION_DAYS = 30
    old = AdminAction.objects.create(method="POST", path="/api/admin/x/", status_code=200)
    AdminAction.objects.filter(pk=old.pk).update(created_at=timezone.now() - timedelta(days=31))
    AdminAction.objects.create(method="POST", path="/api/admin/y/", status_code=200)
    assert prune_old() == 1
    assert AdminAction.objects.count() == 1
