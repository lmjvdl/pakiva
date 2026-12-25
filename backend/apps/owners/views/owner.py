from rest_framework import viewsets
from rest_framework.serializers import ModelSerializer

from apps.catalog.codenames import PRODUCT_VIEW
from apps.owners.codenames import OWNER_MANAGE, OWNER_VIEW
from apps.owners.models import Owner
from apps.owners.serializers.owner import OwnerNameSerializer, OwnerSerializer
from apps.rbac.mixins import PermissionByActionMixin
from apps.rbac.permissions import has_any_permission, has_permission
from apps.rbac.services.access import user_has_permission


class OwnerAdminViewSet(PermissionByActionMixin, viewsets.ModelViewSet):
    """Admin CRUD for product owners."""

    queryset = Owner.objects.all()
    search_fields = ("name", "mobile")
    permission_classes = [has_permission(OWNER_MANAGE)]
    permission_map = {name: [has_any_permission(OWNER_VIEW, PRODUCT_VIEW)] for name in ("list", "retrieve")}

    def get_serializer_class(self) -> type[ModelSerializer]:
        reading = self.action in ("list", "retrieve")
        return OwnerNameSerializer if reading and not user_has_permission(self.request.user, OWNER_VIEW) else OwnerSerializer
