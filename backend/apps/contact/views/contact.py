from rest_framework import viewsets
from rest_framework.permissions import AllowAny
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.responses import success_response
from apps.contact.codenames import CONTACT_MANAGE
from apps.contact.models import ContactChannel, ContactPage
from apps.contact.serializers.contact import (
    ContactChannelAdminSerializer,
    ContactChannelPublicSerializer,
    ContactPageSerializer,
)
from apps.rbac.permissions import has_permission


class ContactPublicView(APIView):
    """Public contact page: texts plus the active channels in display order."""

    permission_classes = [AllowAny]

    def get(self, request: Request) -> Response:
        channels = ContactChannel.objects.filter(is_active=True)
        return success_response({
            **ContactPageSerializer(ContactPage.load()).data,
            "channels": ContactChannelPublicSerializer(channels, many=True).data,
        })


class ContactPageAdminView(APIView):
    """Admin: read/update the contact page texts."""

    permission_classes = [has_permission(CONTACT_MANAGE)]

    def get(self, request: Request) -> Response:
        return success_response(ContactPageSerializer(ContactPage.load()).data)

    def put(self, request: Request) -> Response:
        serializer = ContactPageSerializer(ContactPage.load(), data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return success_response(serializer.data, "تنظیمات صفحه‌ی ارتباط با ما ذخیره شد.")


class ContactChannelAdminViewSet(viewsets.ModelViewSet):
    queryset = ContactChannel.objects.all()
    serializer_class = ContactChannelAdminSerializer
    permission_classes = [has_permission(CONTACT_MANAGE)]
    pagination_class = None
