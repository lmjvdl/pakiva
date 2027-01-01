from rest_framework.routers import DefaultRouter
from django.urls import path

from apps.catalog.views.admin import AttributeAdminViewSet, CategoryAdminViewSet, ColorAdminViewSet, ProductAdminViewSet
from apps.catalog.views.public import CategoryTreeView, ProductViewSet

public_router = DefaultRouter()
public_router.register("products", ProductViewSet, basename="product")

admin_router = DefaultRouter()
admin_router.register("categories", CategoryAdminViewSet, basename="admin-category")
admin_router.register("attributes", AttributeAdminViewSet, basename="admin-attribute")
admin_router.register("colors", ColorAdminViewSet, basename="admin-color")
admin_router.register("products", ProductAdminViewSet, basename="admin-product")

urlpatterns = [
    path("categories/", CategoryTreeView.as_view(), name="category-tree"),
    path("facets/", ProductViewSet.as_view({"get": "facets"}), name="facets"),
    *public_router.urls,
]
admin_urlpatterns = admin_router.urls
