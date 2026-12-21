from rest_framework import mixins, viewsets
from rest_framework.decorators import action
from rest_framework.request import Request
from rest_framework.response import Response

from apps.common.responses import success_response
from apps.notifications import messages
from apps.notifications.serializers.notification import NotificationIdsSerializer, NotificationSerializer, ReadAllSerializer
from apps.notifications.services import notifications as service
from apps.rbac.permissions import IsAdminStaff


class NotificationViewSet(mixins.ListModelMixin, viewsets.GenericViewSet):
    """Admin: the signed-in staff member's notification feed and read state."""

    serializer_class = NotificationSerializer
    permission_classes = [IsAdminStaff]

    def get_queryset(self):
        queryset = service.recent_for(self.request.user)
        params = self.request.query_params
        if params.get("unread") == "1":
            queryset = queryset.filter(is_read=False)
        if params.get("category"):
            queryset = queryset.filter(category=params["category"])
        return queryset

    @action(detail=False, methods=["get"])
    def summary(self, request: Request) -> Response:
        return success_response(service.unread_summary(request.user))

    @action(detail=False, methods=["post"])
    def read(self, request: Request) -> Response:
        serializer = NotificationIdsSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        service.mark_read(request.user, serializer.validated_data["ids"])
        return success_response(service.unread_summary(request.user), messages.MARKED_READ)

    @action(detail=False, methods=["post"])
    def unread(self, request: Request) -> Response:
        serializer = NotificationIdsSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        service.mark_unread(request.user, serializer.validated_data["ids"])
        return success_response(service.unread_summary(request.user), messages.MARKED_UNREAD)

    @action(detail=False, methods=["post"], url_path="read-all")
    def read_all(self, request: Request) -> Response:
        serializer = ReadAllSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        service.mark_all_read(request.user, serializer.validated_data["category"])
        return success_response(service.unread_summary(request.user), messages.MARKED_READ)
