from rest_framework.routers import DefaultRouter

from apps.notifications.views.admin import NotificationViewSet

router = DefaultRouter()
router.register("", NotificationViewSet, basename="admin-notification")
admin_urlpatterns = router.urls
