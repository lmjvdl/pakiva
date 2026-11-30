from rest_framework import viewsets

from apps.owners.codenames import OWNER_MANAGE, OWNER_VIEW
from apps.owners.models import Owner
from apps.owners.serializers.owner import OwnerSerializer
from apps.rbac.mixins import PermissionByActionMixin
from apps.rbac.permissions import has_permission


class OwnerAdminViewSet(PermissionByActionMixin, viewsets.ModelViewSet):
    """Admin CRUD for product owners."""

    queryset = Owner.objects.all()
    serializer_class = OwnerSerializer
    search_fields = ("name", "mobile")
    permission_classes = [has_permission(OWNER_MANAGE)]
    permission_map = {"list": [has_permission(OWNER_VIEW)], "retrieve": [has_permission(OWNER_VIEW)]}
