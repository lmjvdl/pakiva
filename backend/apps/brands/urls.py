from rest_framework.routers import DefaultRouter

from apps.brands.views.brand import BrandAdminViewSet, BrandPublicViewSet

public_router = DefaultRouter()
public_router.register("brands", BrandPublicViewSet, basename="brand")

admin_router = DefaultRouter()
admin_router.register("brands", BrandAdminViewSet, basename="admin-brand")

urlpatterns = public_router.urls
admin_urlpatterns = admin_router.urls
