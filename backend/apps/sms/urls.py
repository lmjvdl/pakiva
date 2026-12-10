from rest_framework.routers import DefaultRouter

from apps.sms.views.admin import SmsAdminRecipientViewSet, SmsLogViewSet, SmsProviderViewSet, SmsTemplateViewSet

router = DefaultRouter()
router.register("providers", SmsProviderViewSet, basename="admin-sms-provider")
router.register("templates", SmsTemplateViewSet, basename="admin-sms-template")
router.register("admin-recipients", SmsAdminRecipientViewSet, basename="admin-sms-recipient")
router.register("logs", SmsLogViewSet, basename="admin-sms-log")

admin_urlpatterns = router.urls
