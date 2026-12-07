from django.db.models import ProtectedError
from rest_framework import serializers, viewsets
from rest_framework.permissions import AllowAny
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.responses import success_response
from apps.contact.codenames import CONTACT_MANAGE
from apps.contact.models import ChannelGroup, ChannelType, ContactChannel, ContactPage
from apps.contact.serializers.contact import (
    ChannelGroupSerializer,
    ChannelTypeSerializer,
    ContactChannelAdminSerializer,
    ContactChannelPublicSerializer,
    ContactPageSerializer,
)
from apps.rbac.permissions import has_permission


class ContactPublicView(APIView):
    """Public contact page: texts, the active groups and the active channels in display order."""

    permission_classes = [AllowAny]

    def get(self, request: Request) -> Response:
        channels = ContactChannel.objects.filter(is_active=True, type__is_active=True, type__group__is_active=True).select_related("type", "type__group")
        groups = ChannelGroup.objects.filter(is_active=True)
        channels = sorted(channels, key=lambda channel: (channel.type.group.sort_order, channel.type.group_id, channel.sort_order, channel.id))
        return success_response({
            **ContactPageSerializer(ContactPage.load()).data,
            "groups": ChannelGroupSerializer(groups, many=True).data,
            "channels": ContactChannelPublicSerializer(channels, many=True, context={"request": request}).data,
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


class ContactAdminViewSet(viewsets.ModelViewSet):
    """Admin CRUD base: no pagination, and deleting a row still in use answers with a clear message."""

    permission_classes = [has_permission(CONTACT_MANAGE)]
    pagination_class = None
    in_use_message = "این مورد در حال استفاده است و حذف نمی‌شود."

    def perform_destroy(self, instance) -> None:
        try:
            instance.delete()
        except ProtectedError as error:
            raise serializers.ValidationError(self.in_use_message) from error


class ChannelGroupAdminViewSet(ContactAdminViewSet):
    queryset = ChannelGroup.objects.all()
    serializer_class = ChannelGroupSerializer
    in_use_message = "این گروه نوع راه ارتباطی دارد؛ ابتدا آن‌ها را به گروه دیگری ببرید."


class ChannelTypeAdminViewSet(ContactAdminViewSet):
    queryset = ChannelType.objects.select_related("group")
    serializer_class = ChannelTypeSerializer
    in_use_message = "برای این نوع راه ارتباطی کانال ثبت شده است؛ ابتدا کانال‌ها را حذف کنید."


class ContactChannelAdminViewSet(ContactAdminViewSet):
    queryset = ContactChannel.objects.select_related("type")
    serializer_class = ContactChannelAdminSerializer
