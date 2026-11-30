from rest_framework.routers import DefaultRouter

from apps.owners.views.owner import OwnerAdminViewSet

router = DefaultRouter()
router.register("owners", OwnerAdminViewSet, basename="admin-owner")

admin_urlpatterns = router.urls
