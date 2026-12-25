from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.request import Request
from rest_framework.response import Response

from apps.common import messages
from apps.common.exceptions import DomainError
from apps.common.responses import success_response
from apps.rbac.mixins import PermissionByActionMixin
from apps.rbac.permissions import has_any_permission, has_permission
from apps.rbac.selectors.permission_selectors import staff_with_permission
from apps.rbac.services.access import user_has_permission
from apps.tickets.codenames import DEPARTMENT_MANAGE, TICKET_MANAGE, TICKET_REPLY, TICKET_VIEW
from apps.tickets.models import Department, TicketStatus
from apps.tickets.selectors.tickets import admin_tickets
from apps.tickets.serializers.ticket import (
    AdminTicketDetailSerializer, AdminTicketListSerializer, AdminTicketUpdateSerializer, DepartmentSerializer, ReplySerializer,
)
from apps.tickets.services import tickets as service


class AdminTicketViewSet(PermissionByActionMixin, viewsets.ReadOnlyModelViewSet):
    """Support desk: list with SLA flags, reply, internal notes, status/priority/assignment."""

    permission_classes = [has_permission(TICKET_VIEW)]
    permission_map = {"reply": [has_permission(TICKET_REPLY)], "update_ticket": [has_permission(TICKET_MANAGE)]}
    parser_classes = [JSONParser, MultiPartParser, FormParser]
    filterset_fields = ("status", "priority", "department", "assigned_to")
    search_fields = ("number", "subject", "user__mobile")
    ordering_fields = ("last_activity_at", "created_at", "sla_due_at", "priority")

    def get_queryset(self):
        queryset = admin_tickets()
        if self.request.query_params.get("overdue") == "true":
            queryset = queryset.filter(is_overdue=True)
        return queryset

    def get_serializer_class(self):
        return AdminTicketDetailSerializer if self.action == "retrieve" else AdminTicketListSerializer

    def _detail(self, request: Request, ticket, message: str) -> Response:
        fresh = admin_tickets().get(pk=ticket.pk)
        return success_response(AdminTicketDetailSerializer(fresh, context={"request": request}).data, message)

    @action(detail=False, methods=["get"], pagination_class=None, filterset_fields=(), search_fields=())
    def assignees(self, request: Request) -> Response:
        """Staff who can answer tickets, as a pick-list."""
        return success_response([{"id": user.pk, "name": user.get_full_name() or user.username} for user in staff_with_permission(TICKET_REPLY)])

    @action(detail=True, methods=["post"])
    def reply(self, request: Request, pk: str | None = None) -> Response:
        serializer = ReplySerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        ticket = self.get_object()
        internal = serializer.validated_data["internal"]
        service.staff_reply(ticket, request.user, serializer.validated_data["body"], request.FILES.getlist("attachments"), internal=internal)
        return self._detail(request, ticket, messages.TICKET_NOTE_ADDED if internal else messages.TICKET_STAFF_REPLIED)

    @action(detail=True, methods=["patch"], url_path="manage")
    def update_ticket(self, request: Request, pk: str | None = None) -> Response:
        serializer = AdminTicketUpdateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        ticket, data = self.get_object(), serializer.validated_data
        assignee = data.get("assigned_to")
        if assignee and not user_has_permission(assignee, TICKET_REPLY):
            raise DomainError(messages.TICKET_BAD_ASSIGNEE)
        for field in ("priority", "department"):
            if field in data:
                setattr(ticket, field, data[field])
        if "assigned_to" in data:
            ticket.assigned_to = assignee
        ticket.save()
        if data.get("status") == "closed":
            service.close_ticket(ticket)
        elif data.get("status") == "open" and ticket.status == TicketStatus.CLOSED:
            service.reopen_ticket(ticket)
        return self._detail(request, ticket, messages.TICKET_UPDATED)


class DepartmentAdminViewSet(PermissionByActionMixin, viewsets.ModelViewSet):
    """Admin CRUD for departments."""

    queryset = Department.objects.all()
    serializer_class = DepartmentSerializer
    permission_classes = [has_permission(DEPARTMENT_MANAGE)]
    permission_map = {name: [has_any_permission(DEPARTMENT_MANAGE, TICKET_VIEW)] for name in ("list", "retrieve")}
    pagination_class = None
