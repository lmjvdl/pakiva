import pytest
from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer
from channels.testing import WebsocketCommunicator
from rest_framework.test import APIClient

from apps.accounts.models import User
from apps.common.realtime import ADMIN_GROUP, publish_event
from apps.common.routing import websocket_urlpatterns
from apps.common.ws_auth import consume_ticket, issue_ticket
from apps.permissions.models import Permission
from apps.rbac.models import Role, UserRole
from channels.routing import URLRouter


def test_publish_event_broadcasts_to_the_admin_group() -> None:
    layer = get_channel_layer()
    channel_name = async_to_sync(layer.new_channel)()
    async_to_sync(layer.group_add)(ADMIN_GROUP, channel_name)
    publish_event("orders_to_process", "سفارش جدید رسید")
    event = async_to_sync(layer.receive)(channel_name)
    assert event["key"] == "orders_to_process"
    assert event["message"] == "سفارش جدید رسید"
    assert event["sound"] == "order"
    async_to_sync(layer.group_discard)(ADMIN_GROUP, channel_name)


def test_publish_event_ignores_unknown_keys() -> None:
    publish_event("not-a-real-event", "x")  # must not raise


@pytest.mark.django_db
def test_ticket_is_single_use_and_resolves_to_the_issuing_user() -> None:
    user = User.objects.create_user(username="staffer", password="pw-123456")
    ticket = issue_ticket(user)
    assert consume_ticket(ticket) == user.pk
    assert consume_ticket(ticket) is None


def test_unknown_ticket_resolves_to_nothing() -> None:
    assert consume_ticket("does-not-exist") is None


@pytest.mark.django_db
def test_realtime_ticket_endpoint_requires_admin_staff() -> None:
    client = APIClient()
    customer = User.objects.create_user(username="customer", password="pw-123456")
    client.force_authenticate(customer)
    assert client.post("/api/admin/realtime/ticket/").status_code == 403

    role = Role.objects.create(slug="ops", title="Operations")
    role.permissions.add(Permission.objects.create(codename="orders.view", app_label="orders"))
    staff = User.objects.create_user(username="staff", password="pw-123456")
    UserRole.objects.create(user=staff, role=role)
    client.force_authenticate(staff)
    response = client.post("/api/admin/realtime/ticket/")
    assert response.status_code == 200
    assert isinstance(response.json()["data"]["ticket"], str)


@pytest.mark.django_db
@pytest.mark.asyncio
async def test_consumer_rejects_a_missing_or_invalid_ticket() -> None:
    app = URLRouter(websocket_urlpatterns)
    communicator = WebsocketCommunicator(app, "/ws/admin/events/")
    connected, _ = await communicator.connect()
    assert connected is False
    await communicator.disconnect()


@pytest.mark.django_db
@pytest.mark.asyncio
async def test_consumer_accepts_a_valid_ticket_and_relays_events() -> None:
    from asgiref.sync import sync_to_async

    user = await sync_to_async(User.objects.create_superuser)(username="root2", password="pw-123456")
    ticket = await sync_to_async(issue_ticket)(user)

    app = URLRouter(websocket_urlpatterns)
    communicator = WebsocketCommunicator(app, f"/ws/admin/events/?ticket={ticket}")
    connected, _ = await communicator.connect()
    assert connected is True

    snapshot = await communicator.receive_json_from()
    assert snapshot["type"] == "snapshot" and snapshot["online"] == 0 and snapshot["counts"]["open_tickets"] == 0

    await sync_to_async(publish_event)("open_tickets", "تیکت جدید")
    response = await communicator.receive_json_from()
    assert response["type"] == "event"
    assert response["key"] == "open_tickets"
    assert response["message"] == "تیکت جدید"

    await communicator.disconnect()


@pytest.mark.django_db
@pytest.mark.asyncio
async def test_numbers_are_pushed_regularly_and_on_request(monkeypatch) -> None:
    from asgiref.sync import sync_to_async

    from apps.common import consumers, presence

    monkeypatch.setattr(consumers, "SNAPSHOT_SECONDS", 0.05)
    monkeypatch.setattr(consumers, "REFRESH_MIN_SECONDS", 0)
    presence.reset_local()
    user = await sync_to_async(User.objects.create_superuser)(username="root3", password="pw-123456")
    ticket = await sync_to_async(issue_ticket)(user)
    communicator = WebsocketCommunicator(URLRouter(websocket_urlpatterns), f"/ws/admin/events/?ticket={ticket}")
    assert (await communicator.connect())[0] is True
    assert (await communicator.receive_json_from())["online"] == 0
    presence.touch("visitor-aaaa-1111")
    assert (await communicator.receive_json_from())["online"] == 1
    monkeypatch.setattr(consumers, "SNAPSHOT_SECONDS", 60)
    await communicator.receive_json_from()
    await communicator.send_json_to({"action": "refresh"})
    assert (await communicator.receive_json_from())["type"] == "snapshot"
    await communicator.disconnect()


@pytest.mark.django_db
def test_snapshot_is_limited_to_what_the_staff_member_may_see() -> None:
    from apps.common.live import live_snapshot

    role = Role.objects.create(slug="ops", title="Operations")
    role.permissions.add(Permission.objects.create(codename="orders.view", app_label="orders"))
    staff = User.objects.create_user(username="staff", password="pw-123456")
    assert live_snapshot(staff.pk) is None
    UserRole.objects.create(user=staff, role=role)
    snapshot = live_snapshot(staff.pk)
    assert snapshot is not None and snapshot["online"] is None and snapshot["counts"] == {} and "unread" in snapshot["notifications"]
    User.objects.filter(pk=staff.pk).update(is_active=False)
    assert live_snapshot(staff.pk) is None
