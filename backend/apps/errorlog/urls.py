from rest_framework.routers import DefaultRouter

from apps.errorlog.views.admin import ErrorEventViewSet

router = DefaultRouter()
router.register("events", ErrorEventViewSet, basename="admin-error-event")
admin_urlpatterns = router.urls
