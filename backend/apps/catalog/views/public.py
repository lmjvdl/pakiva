from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.catalog.filters import AttributeFilterBackend, InStockFirstOrderingFilter, NormalizedSearchFilter, ProductFilterSet
from apps.catalog.models import Category
from apps.catalog.selectors.categories import category_tree
from apps.catalog.selectors.facets import build_facets
from apps.catalog.selectors.products import amazing_offers, best_sellers, public_products
from apps.catalog.serializers.product_public import ProductDetailSerializer, ProductListSerializer
from apps.common.responses import success_response
from django.conf import settings
from django_filters.rest_framework import DjangoFilterBackend


class CategoryTreeView(APIView):
    """Nested category tree for menus and the drawer."""

    permission_classes = [AllowAny]

    def get(self, request: Request) -> Response:
        return success_response(category_tree())


class ProductViewSet(viewsets.ReadOnlyModelViewSet):
    """Storefront products: filter, search, sort and paginate."""

    permission_classes = [AllowAny]
    lookup_field = "slug"
    filter_backends = [DjangoFilterBackend, AttributeFilterBackend, NormalizedSearchFilter, InStockFirstOrderingFilter]
    filterset_class = ProductFilterSet
    search_fields = ("title", "sku", "brand__name", "brand__english_name", "category__name", "short_description", "variants__option_name")
    ordering_fields = ("final_price", "sold_count", "created_at", "discount_percent")
    ordering = ("-created_at",)

    def get_queryset(self):
        return public_products()

    def get_serializer_class(self):
        return ProductDetailSerializer if self.action == "retrieve" else ProductListSerializer

    @action(detail=False, methods=["get"], url_path="amazing", pagination_class=None)
    def amazing(self, request: Request) -> Response:
        """Discounted products for the 'شگفت‌انگیز' slider."""
        limit = settings.AMAZING_OFFERS_LIMIT
        data = ProductListSerializer(amazing_offers(limit), many=True, context={"request": request}).data
        return success_response(data)

    @action(detail=False, methods=["get"], url_path="best-sellers", pagination_class=None)
    def best_sellers(self, request: Request) -> Response:
        """Top sellers for the home slider."""
        limit = settings.BEST_SELLERS_LIMIT
        data = ProductListSerializer(best_sellers(limit), many=True, context={"request": request}).data
        return success_response(data)


class FacetsView(APIView):
    """Available filters for a category/search context."""

    permission_classes = [AllowAny]

    def get(self, request: Request) -> Response:
        queryset = public_products()
        category = Category.objects.filter(slug=request.query_params.get("category", "")).first()
        category_ids: list[int] = []
        if category:
            queryset = queryset.filter(category__path__startswith=category.path)
            category_ids = [int(p) for p in category.path.strip("/").split("/")]
        return success_response(build_facets(queryset, category_ids))
