from rest_framework import mixins, viewsets
from rest_framework.generics import ListAPIView

from apps.permissions.models import Permission
from apps.rbac.codenames import ROLE_MANAGE, ROLE_VIEW
from apps.rbac.mixins import PermissionByActionMixin
from apps.rbac.models import Role
from apps.rbac.permissions import has_permission
from apps.rbac.serializers.role import PermissionSerializer, RoleSerializer


class RoleViewSet(PermissionByActionMixin, viewsets.ModelViewSet):
    """Admin CRUD for roles."""

    queryset = Role.objects.prefetch_related("permissions").order_by("id")
    serializer_class = RoleSerializer
    permission_map = {
        "list": [has_permission(ROLE_VIEW)],
        "retrieve": [has_permission(ROLE_VIEW)],
    }
    permission_classes = [has_permission(ROLE_MANAGE)]


class PermissionListView(ListAPIView):
    """All declared permission codenames."""

    queryset = Permission.objects.all()
    serializer_class = PermissionSerializer
    permission_classes = [has_permission(ROLE_VIEW)]
    pagination_class = None
