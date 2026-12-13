import pytest
from rest_framework.test import APIClient

from apps.accounts.models import User
from apps.common.realtime import publish_event
from apps.notifications.models import AdminNotification
from apps.notifications.services.notifications import prune_old


@pytest.fixture
def staff(db) -> User:
    return User.objects.create_superuser(username="boss", password="pw-123456")


@pytest.fixture
def client(staff) -> APIClient:
    api = APIClient()
    api.force_authenticate(staff)
    return api


@pytest.fixture(autouse=True)
def _clean(db) -> None:
    AdminNotification.objects.all().delete()


@pytest.mark.django_db
def test_publish_event_persists_a_notification() -> None:
    publish_event("order_placed", "سفارش N1 ثبت شد")
    item = AdminNotification.objects.get(message="سفارش N1 ثبت شد")
    assert (item.key, item.category, item.message) == ("order_placed", "orders", "سفارش N1 ثبت شد")


@pytest.mark.django_db
def test_feed_summary_and_read_state_are_per_user(client, staff) -> None:
    publish_event("order_placed", "a")
    publish_event("open_tickets", "b")
    assert client.get("/api/admin/notifications/summary/").json()["data"] == {"unread": 2, "by_category": {"orders": 1, "support": 1}}
    first = client.get("/api/admin/notifications/").json()["data"]["results"][0]
    assert first["is_read"] is False

    assert client.post("/api/admin/notifications/read/", {"ids": [first["id"]]}, format="json").json()["data"]["unread"] == 1
    assert client.get("/api/admin/notifications/?unread=1").json()["data"]["count"] == 1

    other = User.objects.create_superuser(username="other", password="pw-123456")
    other_client = APIClient()
    other_client.force_authenticate(other)
    assert other_client.get("/api/admin/notifications/summary/").json()["data"]["unread"] == 2

    assert client.post("/api/admin/notifications/unread/", {"ids": [first["id"]]}, format="json").json()["data"]["unread"] == 2
    assert client.post("/api/admin/notifications/read-all/", {"category": "orders"}, format="json").json()["data"]["unread"] == 1
    assert client.post("/api/admin/notifications/read-all/", {}, format="json").json()["data"]["unread"] == 0


@pytest.mark.django_db
def test_customers_cannot_read_the_feed() -> None:
    customer = User.objects.create_user(username="c", password="pw-123456")
    api = APIClient()
    api.force_authenticate(customer)
    assert api.get("/api/admin/notifications/").status_code == 403


@pytest.mark.django_db
def test_prune_removes_only_old_notifications() -> None:
    publish_event("order_placed", "old")
    publish_event("order_placed", "new")
    from datetime import timedelta

    from django.utils import timezone

    AdminNotification.objects.filter(message="old").update(created_at=timezone.now() - timedelta(days=40))
    assert prune_old() >= 1
    assert list(AdminNotification.objects.values_list("message", flat=True)) == ["new"]
