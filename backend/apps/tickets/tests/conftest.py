import pytest
from django.core.cache import cache
from rest_framework.test import APIClient

from apps.accounts.models import User
from apps.permissions.services.sync import sync_permissions
from apps.rbac.models import Role, UserRole
from apps.sms.models import SmsTemplate
from apps.tickets.models import Department


@pytest.fixture(autouse=True)
def _clear_cache() -> None:
    cache.clear()


@pytest.fixture
def department(db) -> Department:
    return Department.objects.create(name="پشتیبانی", slug="support", response_sla_hours=24)


@pytest.fixture
def customer(db) -> User:
    return User.objects.create(username="09130000000", mobile="09130000000")


@pytest.fixture
def other(db) -> User:
    return User.objects.create(username="09130000001", mobile="09130000001")


@pytest.fixture
def api(customer) -> APIClient:
    client = APIClient()
    client.force_authenticate(customer)
    return client


@pytest.fixture
def admin(db) -> APIClient:
    client = APIClient()
    client.force_authenticate(User.objects.create_superuser(username="root", password="pw-123456"))
    return client


@pytest.fixture
def support_agent(db) -> User:
    from apps.permissions.models import Permission
    from apps.tickets.codenames import TICKET_REPLY, TICKET_VIEW
    sync_permissions()
    user = User.objects.create_user(username="agent", password="pw-123456")
    role = Role.objects.create(slug="support", title="پشتیبانی")
    role.permissions.set(Permission.objects.filter(codename__in=[TICKET_VIEW, TICKET_REPLY]))
    UserRole.objects.create(user=user, role=role)
    return user


@pytest.fixture
def reply_template(db) -> SmsTemplate:
    return SmsTemplate.objects.update_or_create(key="ticket_reply", defaults={"title": "t", "body": "پاسخ {ticket_number}"})[0]


def new_ticket(api, department, **extra):
    payload = {"department": department.pk, "subject": "مشکل در سفارش", "body": "سلام، کمک می‌خواهم", **extra}
    return api.post("/api/support/tickets/", payload, format="multipart")
