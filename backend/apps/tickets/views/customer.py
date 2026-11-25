from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.generics import ListAPIView
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common import messages
from apps.common.responses import success_response
from apps.tickets.models import Department
from apps.tickets.selectors.tickets import ticket_summary, user_tickets
from apps.tickets.serializers.ticket import (
    DepartmentPublicSerializer, RatingSerializer, ReplySerializer, TicketCreateSerializer,
    TicketDetailSerializer, TicketListSerializer,
)
from apps.tickets.services import tickets as service


class DepartmentListView(ListAPIView):
    """Active departments for the new-ticket form."""

    queryset = Department.objects.filter(is_active=True)
    serializer_class = DepartmentPublicSerializer
    permission_classes = [AllowAny]
    pagination_class = None


class TicketSummaryView(APIView):
    """Counters for the dashboard widget."""

    permission_classes = [IsAuthenticated]

    def get(self, request: Request) -> Response:
        return success_response(ticket_summary(request.user))


class TicketViewSet(viewsets.ReadOnlyModelViewSet):
    """The current user's tickets."""

    permission_classes = [IsAuthenticated]
    lookup_field = "number"
    parser_classes = [JSONParser, MultiPartParser, FormParser]
    filterset_fields = ("status",)

    def get_queryset(self):
        return user_tickets(self.request.user)

    def get_serializer_class(self):
        return TicketDetailSerializer if self.action == "retrieve" else TicketListSerializer

    def _detail(self, request: Request, ticket, message: str, http_status: int = status.HTTP_200_OK) -> Response:
        return success_response(TicketDetailSerializer(ticket, context={"request": request}).data, message, http_status)

    def create(self, request: Request) -> Response:
        serializer = TicketCreateSerializer(data=request.data, context={"user": request.user})
        serializer.is_valid(raise_exception=True)
        ticket = service.create_ticket(request.user, files=request.FILES.getlist("attachments"), **serializer.validated_data)
        return self._detail(request, ticket, messages.TICKET_CREATED, status.HTTP_201_CREATED)

    @action(detail=True, methods=["post"])
    def reply(self, request: Request, number: str | None = None) -> Response:
        serializer = ReplySerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        ticket = self.get_object()
        service.customer_reply(ticket, request.user, serializer.validated_data["body"], request.FILES.getlist("attachments"))
        return self._detail(request, ticket, messages.TICKET_REPLIED)

    @action(detail=True, methods=["post"])
    def close(self, request: Request, number: str | None = None) -> Response:
        return self._detail(request, service.close_ticket(self.get_object()), messages.TICKET_CLOSED)

    @action(detail=True, methods=["post"])
    def reopen(self, request: Request, number: str | None = None) -> Response:
        return self._detail(request, service.reopen_ticket(self.get_object()), messages.TICKET_REOPENED)

    @action(detail=True, methods=["post"])
    def rate(self, request: Request, number: str | None = None) -> Response:
        serializer = RatingSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        ticket = service.rate_ticket(self.get_object(), serializer.validated_data["rating"])
        return self._detail(request, ticket, messages.TICKET_RATED)
