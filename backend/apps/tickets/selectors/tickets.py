from django.db.models import BooleanField, Case, Count, Q, QuerySet, Value, When
from django.utils import timezone

from apps.accounts.models import User
from apps.tickets.models import Ticket, TicketStatus


def with_overdue(queryset: QuerySet[Ticket]) -> QuerySet[Ticket]:
    """Annotate `is_overdue`: waiting for staff past the SLA deadline."""
    overdue = Q(status__in=(TicketStatus.OPEN, TicketStatus.CUSTOMER_REPLY), sla_due_at__lt=timezone.now())
    return queryset.annotate(is_overdue=Case(When(overdue, then=Value(True)), default=Value(False), output_field=BooleanField()))


def user_tickets(user: User) -> QuerySet[Ticket]:
    return with_overdue(Ticket.objects.filter(user=user).select_related("department"))


def admin_tickets() -> QuerySet[Ticket]:
    return with_overdue(Ticket.objects.select_related("department", "user", "assigned_to", "order"))


def ticket_summary(user: User) -> dict[str, int]:
    """Counters for the dashboard widget."""
    return Ticket.objects.filter(user=user).aggregate(
        open=Count("id", filter=~Q(status=TicketStatus.CLOSED)),
        answered=Count("id", filter=Q(status=TicketStatus.ANSWERED)),
    )
