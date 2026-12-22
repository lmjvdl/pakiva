from rest_framework import viewsets
from rest_framework.permissions import AllowAny
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.banners.codenames import BANNER_MANAGE
from apps.banners.models import HomeSection
from apps.banners.serializers.home_section import HomeSectionAdminSerializer
from apps.catalog.selectors.products import in_stock_first, public_products
from apps.catalog.serializers.product_public import ProductListSerializer
from apps.common.responses import success_response
from apps.rbac.permissions import has_permission


class HomeSectionListView(APIView):
    """Active category rows for the home page, each with its top products (empty rows are skipped)."""

    permission_classes = [AllowAny]

    def get(self, request: Request) -> Response:
        rows = []
        for section in HomeSection.objects.filter(is_active=True, category__is_active=True).select_related("category"):
            products = public_products().filter(category__path__startswith=section.category.path).order_by(in_stock_first(), "-sold_count", "-created_at")[: section.limit]
            if not products:
                continue
            rows.append({
                "id": section.pk,
                "title": section.title or section.category.name,
                "category_slug": section.category.slug,
                "products": ProductListSerializer(products, many=True, context={"request": request}).data,
            })
        return success_response(rows)


class HomeSectionAdminViewSet(viewsets.ModelViewSet):
    queryset = HomeSection.objects.select_related("category")
    serializer_class = HomeSectionAdminSerializer
    permission_classes = [has_permission(BANNER_MANAGE)]
    pagination_class = None
