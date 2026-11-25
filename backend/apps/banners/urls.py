from django.urls import path
from rest_framework.routers import DefaultRouter

from apps.banners.views.banner import BannerAdminViewSet, BannerListView

urlpatterns = [path("banners/", BannerListView.as_view(), name="banners")]

router = DefaultRouter()
router.register("banners", BannerAdminViewSet, basename="admin-banner")
admin_urlpatterns = router.urls
