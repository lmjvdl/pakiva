import pytest
from django.core.files.uploadedfile import SimpleUploadedFile
from datetime import timedelta
from django.utils import timezone
from rest_framework.test import APIClient

from apps.tickets.models import Ticket, TicketStatus
from apps.tickets.tests.conftest import new_ticket


@pytest.mark.django_db
def test_create_ticket_sets_sla_and_first_message(api, department) -> None:
    response = new_ticket(api, department)
    assert response.status_code == 201 and response.json()["message"]
    ticket = Ticket.objects.get()
    assert ticket.status == TicketStatus.OPEN and ticket.sla_due_at is not None
    assert ticket.number.startswith("TK") and ticket.messages.count() == 1


@pytest.mark.django_db
def test_requires_auth_and_isolation(api, department, other) -> None:
    number = new_ticket(api, department).json()["data"]["number"]
    assert APIClient().get("/api/support/tickets/").status_code in (401, 403)
    stranger = APIClient()
    stranger.force_authenticate(other)
    assert stranger.get(f"/api/support/tickets/{number}/").status_code == 404
    assert stranger.get("/api/support/tickets/").json()["data"]["count"] == 0


@pytest.mark.django_db
def test_open_ticket_cap(api, department, settings) -> None:
    settings.TICKET_MAX_OPEN_PER_USER = 2
    new_ticket(api, department)
    new_ticket(api, department)
    assert new_ticket(api, department).status_code == 429


@pytest.mark.django_db
def test_attachment_rules(api, department) -> None:
    good = SimpleUploadedFile("a.png", b"\x89PNG\r\n\x1a\n" + b"0" * 8, content_type="image/png")
    assert new_ticket(api, department, attachments=good).status_code == 201
    bad = SimpleUploadedFile("evil.exe", b"MZ", content_type="application/octet-stream")
    assert new_ticket(api, department, attachments=bad).status_code == 400
    fake_type = SimpleUploadedFile("x.png", b"data", content_type="text/html")
    assert new_ticket(api, department, attachments=fake_type).status_code == 400


@pytest.mark.django_db
def test_reply_close_reopen_and_rate(api, department) -> None:
    number = new_ticket(api, department).json()["data"]["number"]
    base = f"/api/support/tickets/{number}"
    assert api.post(f"{base}/reply/", {"body": "ادامه"}, format="json").json()["data"]["status"] == "customer_reply"
    assert api.post(f"{base}/rate/", {"rating": 5}, format="json").status_code == 400
    assert api.post(f"{base}/close/").json()["data"]["status"] == "closed"
    assert api.post(f"{base}/reply/", {"body": "x"}, format="json").status_code == 400
    assert api.post(f"{base}/rate/", {"rating": 4}, format="json").status_code == 200
    assert api.post(f"{base}/rate/", {"rating": 5}, format="json").status_code == 400
    assert api.post(f"{base}/reopen/").json()["data"]["status"] == "customer_reply"


@pytest.mark.django_db
def test_reopen_window_expires(api, department) -> None:
    number = new_ticket(api, department).json()["data"]["number"]
    api.post(f"/api/support/tickets/{number}/close/")
    Ticket.objects.update(closed_at=timezone.now() - timedelta(days=30))
    assert api.post(f"/api/support/tickets/{number}/reopen/").status_code == 400


@pytest.mark.django_db
def test_foreign_order_rejected(api, department) -> None:
    assert new_ticket(api, department, order_number="PK000000000").status_code == 400


@pytest.mark.django_db
def test_summary(api, department) -> None:
    new_ticket(api, department)
    assert api.get("/api/support/summary/").json()["data"] == {"open": 1, "answered": 0}


@pytest.mark.django_db
def test_attachment_is_private_and_owner_only(api, department, other, settings, tmp_path) -> None:
    settings.PRIVATE_MEDIA_ROOT = tmp_path
    png = SimpleUploadedFile("a.png", b"\x89PNG\r\n\x1a\n" + b"0" * 32, content_type="image/png")
    data = new_ticket(api, department, attachments=png).json()["data"]
    attachment = data["messages"][0]["attachments"][0]
    assert attachment["url"] == f"/api/support/attachments/{attachment['id']}/"
    download = api.get(attachment["url"])
    assert download.status_code == 200 and download["X-Content-Type-Options"] == "nosniff" and b"".join(download.streaming_content).startswith(b"\x89PNG")
    from django.core.files.storage import default_storage
    assert not any(tmp_path.name in p for p in [default_storage.location])
    stranger = APIClient()
    stranger.force_authenticate(other)
    assert stranger.get(attachment["url"]).status_code == 404
    assert APIClient().get(attachment["url"]).status_code in (401, 403)


@pytest.mark.django_db
def test_attachment_with_wrong_signature_rejected(api, department) -> None:
    fake = SimpleUploadedFile("evil.png", b"<html><script>alert(1)</script></html>", content_type="image/png")
    assert new_ticket(api, department, attachments=fake).status_code == 400
    fake_pdf = SimpleUploadedFile("evil.pdf", b"MZ\x90\x00", content_type="application/pdf")
    assert new_ticket(api, department, attachments=fake_pdf).status_code == 400
