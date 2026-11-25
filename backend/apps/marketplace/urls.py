from django.urls import path
from rest_framework.routers import DefaultRouter

from apps.marketplace.views.admin import FeedLogViewSet, MarketplaceViewSet, PushLogViewSet
from apps.marketplace.views.feed import FeedView

urlpatterns = [path("feed/<slug:slug>/", FeedView.as_view(), name="marketplace-feed")]

router = DefaultRouter()
router.register("marketplaces", MarketplaceViewSet, basename="admin-marketplace")
router.register("feed-logs", FeedLogViewSet, basename="admin-feed-log")
router.register("push-logs", PushLogViewSet, basename="admin-push-log")
admin_urlpatterns = router.urls
