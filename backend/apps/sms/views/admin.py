from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.request import Request
from rest_framework.response import Response

from apps.common.responses import success_response
from apps.rbac.permissions import has_permission
from apps.sms.codenames import SMS_LOG_VIEW, SMS_MANAGE
from apps.sms.models import SmsLog, SmsProvider, SmsTemplate
from apps.sms.serializers.provider import SmsLogSerializer, SmsProviderSerializer, SmsTemplateSerializer, TestSmsSerializer
from apps.sms.services.backends import SmsSendError, build_backend


class SmsProviderViewSet(viewsets.ModelViewSet):
    """Admin CRUD for SMS providers."""

    queryset = SmsProvider.objects.all()
    serializer_class = SmsProviderSerializer
    permission_classes = [has_permission(SMS_MANAGE)]
    pagination_class = None

    @action(detail=True, methods=["post"])
    def test(self, request: Request, pk: str | None = None) -> Response:
        """Send a test message through this provider."""
        serializer = TestSmsSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            build_backend(self.get_object()).send(serializer.validated_data["mobile"], "پیامک آزمایشی")
        except (SmsSendError, OSError) as error:
            return Response({"success": False, "message": "ارسال پیامک آزمایشی ناموفق بود.", "data": None, "errors": str(error)}, status=502)
        return success_response(message="پیامک آزمایشی ارسال شد.")


class SmsTemplateViewSet(viewsets.ModelViewSet):
    """Admin CRUD for SMS templates."""

    queryset = SmsTemplate.objects.all()
    serializer_class = SmsTemplateSerializer
    permission_classes = [has_permission(SMS_MANAGE)]
    pagination_class = None


class SmsLogViewSet(viewsets.ReadOnlyModelViewSet):
    """Admin SMS delivery log."""

    queryset = SmsLog.objects.all()
    serializer_class = SmsLogSerializer
    permission_classes = [has_permission(SMS_LOG_VIEW)]
    search_fields = ("mobile", "text")
    filterset_fields = ("success", "provider")
