import django_filters
from rest_framework import mixins, viewsets
from rest_framework.decorators import action
from rest_framework.request import Request
from rest_framework.response import Response

from apps.accounts.codenames import USER_MANAGE, USER_VIEW
from apps.accounts.models import User
from apps.accounts.selectors.users import user_summary, users_with_stats
from apps.accounts.serializers.admin import AdminUserDetailSerializer, AdminUserSerializer
from apps.accounts.services.admin import ensure_can_change_active
from apps.common.responses import success_response
from apps.rbac.mixins import PermissionByActionMixin
from apps.rbac.permissions import has_permission


class AdminUserFilter(django_filters.FilterSet):
    has_orders = django_filters.BooleanFilter(method="filter_has_orders")

    class Meta:
        model = User
        fields = ("is_active", "is_superuser", "has_orders")

    def filter_has_orders(self, queryset, name, value):
        return queryset.filter(orders_count__gt=0) if value else queryset.filter(orders_count=0)


class AdminUserViewSet(PermissionByActionMixin, mixins.ListModelMixin, mixins.RetrieveModelMixin, mixins.UpdateModelMixin, viewsets.GenericViewSet):
    """Admin: browse customers with their purchase stats and (de)activate accounts."""

    search_fields = ("mobile", "username", "first_name", "last_name", "email")
    filterset_class = AdminUserFilter
    ordering_fields = ("date_joined", "last_login", "orders_count", "total_spent", "last_order_at")
    http_method_names = ["get", "patch", "head", "options"]
    permission_classes = [has_permission(USER_MANAGE)]
    permission_map = {
        "list": [has_permission(USER_VIEW)], "retrieve": [has_permission(USER_VIEW)], "summary": [has_permission(USER_VIEW)],
    }

    def get_queryset(self):
        return users_with_stats().prefetch_related("addresses__province", "addresses__city")

    def get_serializer_class(self):
        return AdminUserDetailSerializer if self.action == "retrieve" else AdminUserSerializer

    def perform_update(self, serializer) -> None:
        if "is_active" in serializer.validated_data:
            ensure_can_change_active(self.request.user, serializer.instance, serializer.validated_data["is_active"])
        serializer.save()

    @action(detail=False, methods=["get"])
    def summary(self, request: Request) -> Response:
        """Counts shown above the user list."""
        return success_response(user_summary())
