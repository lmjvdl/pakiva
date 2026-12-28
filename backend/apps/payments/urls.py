from django.urls import path
from rest_framework.routers import DefaultRouter

from apps.payments.views.payments import PaymentAdminViewSet, PaymentCallbackView, PaymentGatewayViewSet, SelectableGatewaysView

urlpatterns = [
    path("gateways/", SelectableGatewaysView.as_view(), name="payment-gateways"),
    path("callback/<int:payment_id>/", PaymentCallbackView.as_view(), name="payment-callback"),
    path("callback/<int:payment_id>/<str:token>/", PaymentCallbackView.as_view(), name="payment-callback-signed"),
]

router = DefaultRouter()
router.register("gateways", PaymentGatewayViewSet, basename="admin-gateway")
router.register("payments", PaymentAdminViewSet, basename="admin-payment")
admin_urlpatterns = router.urls
