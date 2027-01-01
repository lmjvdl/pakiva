from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.accounts.views.admin import AdminUserViewSet
from apps.accounts.views.auth import AdminLoginView, LogoutView, OtpRequestView, OtpVerifyView, TokenRefreshView
from apps.accounts.views.profile import AddressViewSet, MeView
from apps.accounts.views.tours import SeenToursView

router = DefaultRouter()
router.register("addresses", AddressViewSet, basename="address")

urlpatterns = [
    path("otp/request/", OtpRequestView.as_view(), name="otp-request"),
    path("otp/verify/", OtpVerifyView.as_view(), name="otp-verify"),
    path("token/refresh/", TokenRefreshView.as_view(), name="token-refresh"),
    path("token/logout/", LogoutView.as_view(), name="token-logout"),
    path("me/", MeView.as_view(), name="me"),
    path("", include(router.urls)),
]

admin_router = DefaultRouter()
admin_router.register("users", AdminUserViewSet, basename="admin-user")

admin_urlpatterns = [
    path("auth/login/", AdminLoginView.as_view(), name="admin-login"),
    path("tours/", SeenToursView.as_view(), name="admin-seen-tours"),
    *admin_router.urls,
]
