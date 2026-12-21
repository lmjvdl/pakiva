from rest_framework import mixins, viewsets

from apps.auditlog.codenames import AUDIT_VIEW
from apps.auditlog.models import AdminAction
from apps.auditlog.serializers.admin_action import AdminActionSerializer
from apps.rbac.permissions import has_permission


class AdminActionViewSet(mixins.ListModelMixin, viewsets.GenericViewSet):
    """Admin: read-only trail of changes made through the admin panel."""

    queryset = AdminAction.objects.all()
    serializer_class = AdminActionSerializer
    permission_classes = [has_permission(AUDIT_VIEW)]
    search_fields = ("user_label", "path", "ip")
    filterset_fields = ("method", "status_code", "user")
    ordering_fields = ("created_at",)
