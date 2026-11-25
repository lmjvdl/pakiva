from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.orders.views.orders import AdminOrderViewSet, CheckoutQuoteView, CheckoutView, MyOrderViewSet

router = DefaultRouter()
router.register("orders", MyOrderViewSet, basename="order")

urlpatterns = [
    path("checkout/quote/", CheckoutQuoteView.as_view(), name="checkout-quote"),
    path("checkout/", CheckoutView.as_view(), name="checkout"),
    path("", include(router.urls)),
]

admin_router = DefaultRouter()
admin_router.register("orders", AdminOrderViewSet, basename="admin-order")
admin_urlpatterns = admin_router.urls
