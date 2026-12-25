from rest_framework import viewsets
from rest_framework.permissions import AllowAny

from apps.brands.codenames import BRAND_MANAGE, BRAND_VIEW
from apps.catalog.codenames import PRODUCT_VIEW
from apps.brands.models import Brand
from apps.brands.selectors.brand import active_brands
from apps.brands.serializers.brand import BrandAdminSerializer, BrandPublicSerializer
from apps.rbac.mixins import PermissionByActionMixin
from apps.rbac.permissions import has_any_permission, has_permission


class BrandPublicViewSet(viewsets.ReadOnlyModelViewSet):
    """Public brand list/detail."""

    queryset = active_brands()
    serializer_class = BrandPublicSerializer
    permission_classes = [AllowAny]
    lookup_field = "slug"
    pagination_class = None
    search_fields = ("name", "english_name")


class BrandAdminViewSet(PermissionByActionMixin, viewsets.ModelViewSet):
    """Admin CRUD for brands."""

    queryset = Brand.objects.all()
    serializer_class = BrandAdminSerializer
    search_fields = ("name", "english_name")
    permission_classes = [has_permission(BRAND_MANAGE)]
    permission_map = {
        "list": [has_any_permission(BRAND_VIEW, PRODUCT_VIEW)],  # also a pick-list of the product form
        "retrieve": [has_any_permission(BRAND_VIEW, PRODUCT_VIEW)],
    }
