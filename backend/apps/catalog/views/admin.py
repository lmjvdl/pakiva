from django.db.models import QuerySet
from django.shortcuts import get_object_or_404
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.filters import OrderingFilter
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.request import Request
from rest_framework.response import Response

from apps.catalog.codenames import ATTRIBUTE_MANAGE, CATEGORY_MANAGE, PRODUCT_MANAGE, PRODUCT_VIEW
from apps.catalog.filters import AdminProductFilterSet, AttributeFilterBackend, NormalizedSearchFilter
from apps.catalog.models import AttributeDefinition, Category, Color, Product, ProductImage, ProductImageKind
from apps.catalog.selectors.categories import category_tree
from apps.catalog.selectors.products import with_pricing
from apps.catalog.serializers.attribute import AttributeAdminSerializer
from apps.catalog.serializers.category import CategoryAdminSerializer
from apps.catalog.serializers.color import ColorAdminSerializer
from apps.catalog.serializers.product_admin import ProductAdminSerializer
from apps.catalog.serializers.product_public import ProductImageSerializer
from apps.catalog.services.category import refresh_category_path
from apps.catalog.services.deletion import delete_product, restore_product
from apps.catalog.services.duplicate import duplicate_product
from apps.catalog.services.product import set_cover_image
from apps.catalog.views.facets import FacetsActionMixin
from apps.common import messages
from apps.common.exceptions import DomainError
from apps.common.responses import success_response
from apps.rbac.mixins import PermissionByActionMixin
from apps.rbac.permissions import has_permission
from apps.shipping.models import ShippingProvider, ShippingProviderKind


class CategoryAdminViewSet(PermissionByActionMixin, viewsets.ModelViewSet):
    """Admin CRUD for categories at any depth."""

    queryset = Category.objects.select_related("parent")
    serializer_class = CategoryAdminSerializer
    parser_classes = [JSONParser, MultiPartParser, FormParser]
    search_fields = ("name", "slug")
    filterset_fields = ("parent", "is_active", "depth")
    permission_classes = [has_permission(CATEGORY_MANAGE)]
    permission_map = {"list": [has_permission(PRODUCT_VIEW)], "retrieve": [has_permission(PRODUCT_VIEW)], "tree": [has_permission(PRODUCT_VIEW)]}

    def perform_create(self, serializer: CategoryAdminSerializer) -> None:
        refresh_category_path(serializer.save())

    def perform_update(self, serializer: CategoryAdminSerializer) -> None:
        refresh_category_path(serializer.save())

    def perform_destroy(self, instance: Category) -> None:
        """Refuse deletion that would drop a subtree or orphan products; deactivation is the safe alternative."""
        if instance.children.exists():
            raise DomainError(messages.CATEGORY_HAS_CHILDREN)
        if instance.products.exists():
            raise DomainError(messages.CATEGORY_HAS_PRODUCTS)
        if Product.deleted_objects.filter(category=instance).exists():
            raise DomainError(messages.CATEGORY_HAS_DELETED_PRODUCTS)
        instance.delete()

    @action(detail=False, methods=["get"], pagination_class=None)
    def tree(self, request: Request) -> Response:
        """Full tree including inactive categories."""
        return success_response(category_tree(only_active=False))


class AttributeAdminViewSet(PermissionByActionMixin, viewsets.ModelViewSet):
    """Admin CRUD for filterable attributes and their options."""

    queryset = AttributeDefinition.objects.prefetch_related("options", "categories")
    serializer_class = AttributeAdminSerializer
    search_fields = ("name", "slug")
    permission_classes = [has_permission(ATTRIBUTE_MANAGE)]
    permission_map = {"list": [has_permission(PRODUCT_VIEW)], "retrieve": [has_permission(PRODUCT_VIEW)]}


class ColorAdminViewSet(PermissionByActionMixin, viewsets.ModelViewSet):
    """Admin CRUD for the shared color palette."""

    queryset = Color.objects.all()
    serializer_class = ColorAdminSerializer
    search_fields = ("name",)
    filterset_fields = ("is_active",)
    permission_classes = [has_permission(PRODUCT_MANAGE)]
    permission_map = {"list": [has_permission(PRODUCT_VIEW)], "retrieve": [has_permission(PRODUCT_VIEW)]}

    def perform_destroy(self, instance: Color) -> None:
        if instance.variants.exists():
            raise DomainError(messages.COLOR_IN_USE)
        instance.delete()


class ProductAdminViewSet(FacetsActionMixin, PermissionByActionMixin, viewsets.ModelViewSet):
    """Admin CRUD for products, including cost price and gallery upload."""

    serializer_class = ProductAdminSerializer
    parser_classes = [JSONParser, MultiPartParser, FormParser]
    filterset_class = AdminProductFilterSet
    filter_backends = [DjangoFilterBackend, AttributeFilterBackend, NormalizedSearchFilter, OrderingFilter]
    search_fields = ("title", "sku", "slug", "variants__option_name")
    ordering_fields = ("created_at", "price", "stock", "sold_count")
    permission_classes = [has_permission(PRODUCT_MANAGE)]
    permission_map = {name: [has_permission(PRODUCT_VIEW)] for name in ("list", "retrieve", "facets", "freight_methods")}

    def get_queryset(self):
        return with_pricing(self._products().select_related("brand", "category").prefetch_related("images", "attribute_values", "variants__color"))

    def _products(self) -> QuerySet[Product]:
        """Deleted products are reachable only through `?deleted=true` on the list and through restore."""
        wants_deleted = self.action == "restore" or (self.action == "list" and self.request.query_params.get("deleted") == "true")
        return Product.deleted_objects.all() if wants_deleted else Product.objects.all()

    def destroy(self, request: Request, *args: object, **kwargs: object) -> Response:
        """Soft-delete a product; one with purchase or sale history can only be deactivated."""
        delete_product(self.get_object())
        return success_response(message=messages.PRODUCT_DELETED)

    @action(detail=True, methods=["post"])
    def restore(self, request: Request, pk: str | None = None) -> Response:
        """Bring a soft-deleted product back to the lists."""
        restore_product(self.get_object())
        return success_response(message=messages.PRODUCT_RESTORED)

    @action(detail=False, methods=["get"], url_path="freight-methods", pagination_class=None)
    def freight_methods(self, request: Request) -> Response:
        """Names of the freight methods a product can be sent with (the methods themselves belong to the settings)."""
        return success_response(list(ShippingProvider.objects.filter(kind=ShippingProviderKind.FREIGHT).values("id", "title")))

    @action(detail=True, methods=["post"])
    def duplicate(self, request: Request, pk: str | None = None) -> Response:
        """Create a hidden, out-of-stock copy to start a similar product from."""
        copy = duplicate_product(self.get_object())
        data = self.get_serializer(self.get_queryset().get(pk=copy.pk)).data
        return success_response(data, messages.PRODUCT_DUPLICATED, status.HTTP_201_CREATED)

    @action(detail=True, methods=["post"], url_path="images")
    def upload_image(self, request: Request, pk: str | None = None) -> Response:
        """Attach an image to the product gallery."""
        product = self.get_object()
        serializer = ProductImageSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save(product=product)
        return success_response(serializer.data, http_status=status.HTTP_201_CREATED)

    @action(detail=True, methods=["post"], url_path=r"images/(?P<image_id>\d+)/cover")
    def set_cover(self, request: Request, pk: str | None = None, image_id: str = "") -> Response:
        """Make a journal image the product's main image."""
        image = get_object_or_404(ProductImage, product=self.get_object(), pk=image_id, kind=ProductImageKind.JOURNAL)
        set_cover_image(image)
        return success_response(message=messages.PRODUCT_COVER_CHANGED)

    @action(detail=True, methods=["delete"], url_path=r"images/(?P<image_id>\d+)")
    def delete_image(self, request: Request, pk: str | None = None, image_id: str = "") -> Response:
        """Remove an image from the gallery."""
        ProductImage.objects.filter(product=self.get_object(), pk=image_id).delete()
        return success_response()
