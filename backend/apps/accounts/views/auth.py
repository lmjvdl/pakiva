from django.conf import settings
from django.contrib.auth import authenticate
from django.utils.decorators import method_decorator
from django.views.decorators.debug import sensitive_post_parameters
from django.core.cache import cache
from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from apps.accounts.serializers.auth import (
    AdminLoginSerializer, OtpRequestSerializer, OtpVerifySerializer, RefreshTokenSerializer,
)
from apps.accounts.serializers.profile import ProfileSerializer
from apps.accounts.services import otp
from apps.accounts.services.tokens import issue_tokens, revoke_refresh, rotate_refresh
from apps.common import messages
from apps.common.responses import success_response
from apps.common.realtime import publish_event
from apps.rbac.services.access import is_admin_staff
from apps.sms.services.send import send_admin_template


def _otp_error(error: otp.OtpError) -> Response:
    return Response(
        {"success": False, "message": error.message, "data": None, "errors": None}, status=error.http_status
    )


class OtpRequestView(APIView):
    """Send a login code to a mobile number."""

    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "login"

    def post(self, request: Request) -> Response:
        serializer = OtpRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            fake_code = otp.request_otp(serializer.validated_data["mobile"])
        except otp.OtpError as error:
            return _otp_error(error)
        if fake_code:
            return success_response({"fake_code": fake_code}, messages.OTP_FAKE_MODE)
        return success_response(message=messages.OTP_SENT)


@method_decorator(sensitive_post_parameters("code", "password"), name="dispatch")
class OtpVerifyView(APIView):
    """Verify a code and return JWT tokens."""

    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "login"

    def post(self, request: Request) -> Response:
        serializer = OtpVerifySerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            user = otp.verify_otp(serializer.validated_data["mobile"], serializer.validated_data["code"])
        except otp.OtpError as error:
            return _otp_error(error)
        data = {**issue_tokens(user), "user": ProfileSerializer(user).data}
        return success_response(data, messages.LOGIN_OK)


@method_decorator(sensitive_post_parameters("code", "password"), name="dispatch")
class AdminLoginView(APIView):
    """Username/password login for the admin panel: superusers and staff holding a role."""

    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "login"

    def post(self, request: Request) -> Response:
        serializer = AdminLoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        lock_key = f"adminlock:{request.META.get('REMOTE_ADDR', '')}:{serializer.validated_data['username'].lower()}"
        if cache.get(lock_key, 0) >= settings.ADMIN_LOGIN_MAX_FAILURES:
            return Response(
                {"success": False, "message": messages.ADMIN_LOCKED, "data": None, "errors": None},
                status=status.HTTP_429_TOO_MANY_REQUESTS,
            )
        user = authenticate(request, **serializer.validated_data)
        if user is None or not is_admin_staff(user):
            failures = cache.get(lock_key, 0) + 1
            cache.set(lock_key, failures, settings.ADMIN_LOGIN_LOCK_SECONDS)
            if failures == settings.ADMIN_LOGIN_MAX_FAILURES:
                publish_event("admin_login_locked", f"ورود ادمین برای «{serializer.validated_data['username'][:30]}» از {request.META.get('REMOTE_ADDR', '')} قفل شد.")
                send_admin_template(
                    "admin_login_locked", quiet_key=lock_key, username=serializer.validated_data["username"][:30], ip=request.META.get("REMOTE_ADDR", ""),
                )
            return Response(
                {"success": False, "message": messages.LOGIN_FAILED, "data": None, "errors": None},
                status=status.HTTP_401_UNAUTHORIZED,
            )
        cache.delete(lock_key)
        data = {**issue_tokens(user), "user": ProfileSerializer(user).data}
        return success_response(data, messages.LOGIN_OK)


class TokenRefreshView(APIView):
    """Rotate the refresh token; the old one is blacklisted after a short grace window."""

    permission_classes = [AllowAny]

    def post(self, request: Request) -> Response:
        serializer = RefreshTokenSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        return success_response(rotate_refresh(serializer.validated_data["refresh"]))


class LogoutView(APIView):
    """Revoke the refresh token so a copied cookie stops working after logout."""

    permission_classes = [AllowAny]

    def post(self, request: Request) -> Response:
        serializer = RefreshTokenSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        revoke_refresh(serializer.validated_data["refresh"])
        return success_response(None, messages.LOGOUT_OK)
