from rest_framework import status, viewsets
from rest_framework.permissions import IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.serializers.profile import AddressSerializer, ProfileSerializer
from apps.accounts.selectors.addresses import user_addresses
from apps.accounts.services.addresses import save_address
from apps.common import messages
from apps.common.exceptions import DomainError
from apps.common.responses import success_response


class MeView(APIView):
    """Current user's profile."""

    permission_classes = [IsAuthenticated]

    def get(self, request: Request) -> Response:
        return success_response(ProfileSerializer(request.user).data)

    def patch(self, request: Request) -> Response:
        serializer = ProfileSerializer(request.user, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return success_response(serializer.data, messages.PROFILE_UPDATED)


class AddressViewSet(viewsets.ModelViewSet):
    """CRUD for the current user's addresses."""

    serializer_class = AddressSerializer
    permission_classes = [IsAuthenticated]
    pagination_class = None

    def get_queryset(self):
        return user_addresses(self.request.user)

    def create(self, request: Request, *args, **kwargs) -> Response:
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        address = save_address(request.user, None, serializer.validated_data)
        return success_response(self.get_serializer(address).data, messages.ADDRESS_CREATED, status.HTTP_201_CREATED)

    def update(self, request: Request, *args, **kwargs) -> Response:
        instance = self.get_object()
        only_default_flag = set(request.data.keys()) <= {"is_default"}
        if instance.has_active_order and not only_default_flag:
            raise DomainError(messages.ADDRESS_LOCKED)
        serializer = self.get_serializer(instance, data=request.data, partial=kwargs.pop("partial", False))
        serializer.is_valid(raise_exception=True)
        address = save_address(request.user, instance, serializer.validated_data)
        return success_response(self.get_serializer(address).data, messages.ADDRESS_UPDATED)

    def destroy(self, request: Request, *args, **kwargs) -> Response:
        instance = self.get_object()
        if instance.has_active_order:
            raise DomainError(messages.ADDRESS_LOCKED)
        instance.delete()
        return success_response(message=messages.ADDRESS_DELETED)
