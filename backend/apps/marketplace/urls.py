from django.urls import path
from rest_framework.routers import DefaultRouter

from apps.marketplace.views.admin import FeedLogViewSet, MarketplaceViewSet, PushLogViewSet
from apps.marketplace.views.feed import FeedView
from apps.marketplace.views.torob import TorobProductsView
from apps.marketplace.views.torob_orders import TorobOrdersView

urlpatterns = [
    path("feed/<slug:slug>/", FeedView.as_view(), name="marketplace-feed"),
    path("torob/v1/orders", TorobOrdersView.as_view(), name="torob-orders-v1"),
    path("torob/v3/products", TorobProductsView.as_view(), name="torob-products-v3"),
]

router = DefaultRouter()
router.register("marketplaces", MarketplaceViewSet, basename="admin-marketplace")
router.register("feed-logs", FeedLogViewSet, basename="admin-feed-log")
router.register("push-logs", PushLogViewSet, basename="admin-push-log")
admin_urlpatterns = router.urls
