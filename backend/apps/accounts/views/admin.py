from django.db.models import Count, Q
from rest_framework import mixins, viewsets

from apps.accounts.codenames import USER_MANAGE, USER_VIEW
from apps.accounts.models import User
from apps.accounts.serializers.admin import AdminUserSerializer
from apps.rbac.mixins import PermissionByActionMixin
from apps.rbac.permissions import has_permission


class AdminUserViewSet(PermissionByActionMixin, mixins.ListModelMixin, mixins.RetrieveModelMixin, mixins.UpdateModelMixin, viewsets.GenericViewSet):
    """Admin: browse customers and (de)activate accounts."""

    serializer_class = AdminUserSerializer
    search_fields = ("mobile", "username", "first_name", "last_name")
    filterset_fields = ("is_active", "is_superuser")
    ordering_fields = ("date_joined", "last_login")
    http_method_names = ["get", "patch", "head", "options"]
    permission_classes = [has_permission(USER_MANAGE)]
    permission_map = {"list": [has_permission(USER_VIEW)], "retrieve": [has_permission(USER_VIEW)]}

    def get_queryset(self):
        return User.objects.annotate(
            orders_count=Count("orders", filter=Q(orders__status__in=["paid", "processing", "shipped", "delivered"]))
        ).order_by("-date_joined")
