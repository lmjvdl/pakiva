import pytest
from datetime import timedelta
from django.utils import timezone
from rest_framework.test import APIClient

from apps.sms.models import SmsLog
from apps.tickets.models import Ticket, TicketStatus
from apps.tickets.tests.conftest import new_ticket


@pytest.fixture
def ticket_number(api, department) -> str:
    return new_ticket(api, department).json()["data"]["number"]


@pytest.mark.django_db
def test_staff_reply_notifies_and_stops_sla(api, admin, ticket_number, reply_template) -> None:
    ticket = Ticket.objects.get()
    response = admin.post(f"/api/admin/support/tickets/{ticket.pk}/reply/", {"body": "در خدمتیم"}, format="json")
    assert response.status_code == 200
    ticket.refresh_from_db()
    assert ticket.status == TicketStatus.ANSWERED and ticket.sla_due_at is None and ticket.first_response_at
    assert ticket.assigned_to is not None
    assert SmsLog.objects.filter(text__contains=ticket_number).exists()


@pytest.mark.django_db
def test_internal_note_hidden_from_customer(api, admin, ticket_number) -> None:
    ticket = Ticket.objects.get()
    admin.post(f"/api/admin/support/tickets/{ticket.pk}/reply/", {"body": "یادداشت محرمانه", "internal": True}, format="json")
    ticket.refresh_from_db()
    assert ticket.status == TicketStatus.OPEN
    customer_view = api.get(f"/api/support/tickets/{ticket_number}/").content.decode()
    assert "یادداشت محرمانه" not in customer_view
    staff_view = admin.get(f"/api/admin/support/tickets/{ticket.pk}/").content.decode()
    assert "یادداشت محرمانه" in staff_view


@pytest.mark.django_db
def test_overdue_filter(api, admin, ticket_number) -> None:
    assert admin.get("/api/admin/support/tickets/?overdue=true").json()["data"]["count"] == 0
    Ticket.objects.update(sla_due_at=timezone.now() - timedelta(hours=1))
    data = admin.get("/api/admin/support/tickets/?overdue=true").json()["data"]
    assert data["count"] == 1 and data["results"][0]["is_overdue"] is True


@pytest.mark.django_db
def test_manage_priority_assign_close(api, admin, ticket_number, support_agent) -> None:
    ticket = Ticket.objects.get()
    url = f"/api/admin/support/tickets/{ticket.pk}/manage/"
    response = admin.patch(url, {"priority": "urgent", "assigned_to": support_agent.pk}, format="json")
    assert response.status_code == 200 and response.json()["data"]["priority"] == "urgent"
    assert admin.patch(url, {"status": "closed"}, format="json").json()["data"]["status"] == "closed"


@pytest.mark.django_db
def test_cannot_assign_non_staff(api, admin, ticket_number, other) -> None:
    ticket = Ticket.objects.get()
    response = admin.patch(f"/api/admin/support/tickets/{ticket.pk}/manage/", {"assigned_to": other.pk}, format="json")
    assert response.status_code == 400


@pytest.mark.django_db
def test_permissions(api, ticket_number, support_agent) -> None:
    ticket = Ticket.objects.get()
    assert api.get("/api/admin/support/tickets/").status_code == 403
    agent = APIClient()
    agent.force_authenticate(support_agent)
    assert agent.get("/api/admin/support/tickets/").status_code == 200
    assert agent.post(f"/api/admin/support/tickets/{ticket.pk}/reply/", {"body": "سلام"}, format="json").status_code == 200
    assert agent.patch(f"/api/admin/support/tickets/{ticket.pk}/manage/", {"priority": "low"}, format="json").status_code == 403


@pytest.mark.django_db
def test_department_admin(admin, department) -> None:
    assert admin.post("/api/admin/support/departments/", {"name": "فنی", "slug": "tech", "response_sla_hours": 8}, format="json").status_code == 201
