from django.urls import path
from rest_framework.routers import DefaultRouter

from apps.shipping.views.admin import ShippingOriginView, ShippingProviderViewSet
from apps.shipping.views.webhook import PostexWebhookView

router = DefaultRouter()
router.register("providers", ShippingProviderViewSet, basename="admin-shipping-provider")

admin_urlpatterns = [path("origin/", ShippingOriginView.as_view(), name="admin-shipping-origin"), *router.urls]

urlpatterns = [path("postex/webhook/", PostexWebhookView.as_view(), name="postex-webhook")]
