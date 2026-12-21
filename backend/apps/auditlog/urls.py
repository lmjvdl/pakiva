from rest_framework.routers import DefaultRouter

from apps.auditlog.views.admin import AdminActionViewSet

router = DefaultRouter()
router.register("actions", AdminActionViewSet, basename="admin-audit-action")
admin_urlpatterns = router.urls
