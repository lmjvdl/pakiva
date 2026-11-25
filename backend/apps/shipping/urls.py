from django.urls import path
from rest_framework.routers import DefaultRouter

from apps.shipping.views.admin import ShippingOriginView, ShippingProviderViewSet

router = DefaultRouter()
router.register("providers", ShippingProviderViewSet, basename="admin-shipping-provider")

admin_urlpatterns = [path("origin/", ShippingOriginView.as_view(), name="admin-shipping-origin"), *router.urls]
