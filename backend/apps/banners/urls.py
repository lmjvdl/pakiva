from django.urls import path
from rest_framework.routers import DefaultRouter

from apps.banners.views.banner import BannerAdminViewSet, BannerListView
from apps.banners.views.home_section import HomeSectionAdminViewSet, HomeSectionListView

urlpatterns = [
    path("banners/", BannerListView.as_view(), name="banners"),
    path("home-sections/", HomeSectionListView.as_view(), name="home-sections"),
]

router = DefaultRouter()
router.register("banners", BannerAdminViewSet, basename="admin-banner")
router.register("home-sections", HomeSectionAdminViewSet, basename="admin-home-section")
admin_urlpatterns = router.urls
