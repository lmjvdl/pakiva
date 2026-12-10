import secrets
from datetime import timedelta

from django.conf import settings
from django.core.files.uploadedfile import UploadedFile
from django.db import transaction
from django.utils import timezone

from apps.accounts.models import User
from apps.common import messages
from apps.common.exceptions import DomainError
from apps.common.realtime import publish_event
from apps.sms.services.send import send_admin_template, send_template
from apps.tickets.models import Department, Ticket, TicketAttachment, TicketMessage, TicketStatus
from apps.tickets.validators.attachments import validate_attachments

WAITING_FOR_STAFF = (TicketStatus.OPEN, TicketStatus.CUSTOMER_REPLY)


def _number() -> str:
    while True:
        number = f"TK{secrets.randbelow(10**8):08d}"
        if not Ticket.objects.filter(number=number).exists():
            return number


def _sla_due(department: Department):
    return timezone.now() + timedelta(hours=department.response_sla_hours)


def _add_message(ticket: Ticket, author: User, body: str, files: list[UploadedFile], *, is_staff: bool, internal: bool = False) -> TicketMessage:
    validate_attachments(files)
    message = TicketMessage.objects.create(ticket=ticket, author=author, body=body, is_staff=is_staff, is_internal=internal)
    for file in files:
        TicketAttachment.objects.create(message=message, file=file, original_name=(file.name or "file")[:200], size=file.size)
    return message


@transaction.atomic
def create_ticket(user: User, *, department: Department, subject: str, priority: str, body: str, order, files: list[UploadedFile]) -> Ticket:
    """Open a ticket with its first message; enforces the per-user open-ticket cap."""
    open_count = Ticket.objects.filter(user=user).exclude(status=TicketStatus.CLOSED).count()
    if open_count >= settings.TICKET_MAX_OPEN_PER_USER:
        raise DomainError(messages.TICKET_LIMIT, 429)
    ticket = Ticket.objects.create(
        number=_number(), user=user, department=department, subject=subject, priority=priority, order=order,
        last_activity_at=timezone.now(), sla_due_at=_sla_due(department),
    )
    _add_message(ticket, user, body, files, is_staff=False)
    publish_event("open_tickets", f"تیکت جدید: {ticket.subject}")
    send_admin_template("ticket_created_admin", ticket_number=ticket.number, subject=ticket.subject)
    return ticket


@transaction.atomic
def customer_reply(ticket: Ticket, user: User, body: str, files: list[UploadedFile]) -> TicketMessage:
    if ticket.status == TicketStatus.CLOSED:
        raise DomainError(messages.TICKET_IS_CLOSED)
    message = _add_message(ticket, user, body, files, is_staff=False)
    ticket.status = TicketStatus.CUSTOMER_REPLY
    ticket.last_activity_at = timezone.now()
    ticket.sla_due_at = _sla_due(ticket.department)
    ticket.save(update_fields=["status", "last_activity_at", "sla_due_at", "updated_at"])
    publish_event("open_tickets", f"پاسخ مشتری در تیکت {ticket.number}")
    return message


@transaction.atomic
def staff_reply(ticket: Ticket, staff: User, body: str, files: list[UploadedFile], *, internal: bool = False) -> TicketMessage:
    """Public reply (changes status, stops SLA, notifies the customer) or an internal note."""
    message = _add_message(ticket, staff, body, files, is_staff=True, internal=internal)
    if internal:
        return message
    now = timezone.now()
    ticket.status = TicketStatus.ANSWERED
    ticket.last_activity_at = now
    ticket.sla_due_at = None
    ticket.first_response_at = ticket.first_response_at or now
    if ticket.assigned_to_id is None:
        ticket.assigned_to = staff
    ticket.save()
    mobile = ticket.user.mobile
    if mobile:
        send_template("ticket_reply", mobile, ticket_number=ticket.number)
    return message


def close_ticket(ticket: Ticket) -> Ticket:
    if ticket.status != TicketStatus.CLOSED:
        ticket.status, ticket.closed_at, ticket.sla_due_at = TicketStatus.CLOSED, timezone.now(), None
        ticket.last_activity_at = ticket.closed_at
        ticket.save()
    return ticket


def reopen_ticket(ticket: Ticket) -> Ticket:
    """Reopen within the allowed window; the SLA clock restarts."""
    if ticket.status != TicketStatus.CLOSED:
        return ticket
    if ticket.closed_at and timezone.now() - ticket.closed_at > timedelta(days=settings.TICKET_REOPEN_DAYS):
        raise DomainError(messages.TICKET_REOPEN_EXPIRED)
    ticket.status, ticket.closed_at = TicketStatus.CUSTOMER_REPLY, None
    ticket.last_activity_at = timezone.now()
    ticket.sla_due_at = _sla_due(ticket.department)
    ticket.save()
    return ticket


def rate_ticket(ticket: Ticket, rating: int) -> Ticket:
    if ticket.status != TicketStatus.CLOSED:
        raise DomainError(messages.TICKET_NOT_CLOSED)
    if ticket.rating is not None:
        raise DomainError(messages.TICKET_ALREADY_RATED)
    ticket.rating = rating
    ticket.save(update_fields=["rating", "updated_at"])
    return ticket
