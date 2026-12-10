from django.urls import path
from rest_framework.routers import DefaultRouter

from apps.marketing.views.admin import DiscountCodeAdminViewSet, SmsCampaignAdminViewSet
from apps.marketing.views.public import ConsentView, DiscountCheckView, UnsubscribeView

urlpatterns = [
    path("consent/", ConsentView.as_view(), name="marketing-consent"),
    path("unsubscribe/", UnsubscribeView.as_view(), name="marketing-unsubscribe"),
    path("discount/check/", DiscountCheckView.as_view(), name="discount-check"),
]

admin_router = DefaultRouter()
admin_router.register("discount-codes", DiscountCodeAdminViewSet, basename="admin-discount-code")
admin_router.register("sms-campaigns", SmsCampaignAdminViewSet, basename="admin-sms-campaign")
admin_urlpatterns = admin_router.urls
