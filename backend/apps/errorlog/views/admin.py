from datetime import timedelta

from django.db.models import Count, Q
from django.utils import timezone
from rest_framework import mixins, viewsets
from rest_framework.decorators import action
from rest_framework.request import Request
from rest_framework.response import Response

from apps.common.responses import success_response
from apps.errorlog.codenames import ERROR_MANAGE, ERROR_VIEW
from apps.errorlog.models import ErrorEvent
from apps.errorlog.serializers.error_event import ErrorEventSerializer
from apps.rbac.mixins import PermissionByActionMixin
from apps.rbac.permissions import has_permission

RECENT_HOURS = 24
RESOLVED_ALL = "همه خطاها به‌عنوان بررسی‌شده علامت خورد."


class ErrorEventViewSet(
    PermissionByActionMixin, mixins.ListModelMixin, mixins.RetrieveModelMixin, mixins.UpdateModelMixin,
    mixins.DestroyModelMixin, viewsets.GenericViewSet,
):
    """Admin: browse failures of external services, mark them reviewed or remove them."""

    queryset = ErrorEvent.objects.all()
    serializer_class = ErrorEventSerializer
    search_fields = ("user_mobile", "order_number", "detail", "method_title")
    filterset_fields = ("source", "operation", "reason", "is_resolved", "fallback_used")
    ordering_fields = ("created_at",)
    http_method_names = ["get", "patch", "delete", "post", "head", "options"]
    permission_classes = [has_permission(ERROR_MANAGE)]
    permission_map = {"list": [has_permission(ERROR_VIEW)], "retrieve": [has_permission(ERROR_VIEW)], "summary": [has_permission(ERROR_VIEW)]}

    @action(detail=False, methods=["get"])
    def summary(self, request: Request) -> Response:
        """Counts shown above the list."""
        since = timezone.now() - timedelta(hours=RECENT_HOURS)
        return success_response(ErrorEvent.objects.aggregate(
            total=Count("pk"), unresolved=Count("pk", filter=Q(is_resolved=False)), recent=Count("pk", filter=Q(created_at__gte=since)),
        ))

    @action(detail=False, methods=["post"], url_path="resolve-all")
    def resolve_all(self, request: Request) -> Response:
        """Mark every open error as reviewed."""
        ErrorEvent.objects.filter(is_resolved=False).update(is_resolved=True)
        return success_response(message=RESOLVED_ALL)
