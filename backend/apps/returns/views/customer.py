from django.http import FileResponse, Http404
from rest_framework import mixins, status, viewsets
from rest_framework.decorators import action
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.throttling import UserRateThrottle
from rest_framework.views import APIView

from apps.common.files import private_file_response
from apps.common.responses import success_response
from apps.common.throttles import WriteThrottleMixin
from apps.returns import messages
from apps.returns.models import ReturnPhoto, ReturnPolicy, ReturnReason
from apps.returns.selectors.requests import requests_queryset
from apps.returns.serializers.policy import ReturnPolicySerializer, ReturnReasonSerializer
from apps.returns.serializers.request import ReturnCreateSerializer, ReturnDetailsSerializer, ReturnRequestSerializer
from apps.returns.services import create, workflow


class ReturnThrottle(UserRateThrottle):
    """Caps how many requests one user can open per hour."""

    scope = "returns"


class ReturnPolicyView(APIView):
    """Public rules and the reasons offered on the request form."""

    permission_classes = [AllowAny]

    def get(self, request: Request) -> Response:
        reasons = ReturnReason.objects.filter(is_active=True)
        return success_response({**ReturnPolicySerializer(ReturnPolicy.load()).data, "reasons": ReturnReasonSerializer(reasons, many=True).data})


class MyReturnViewSet(WriteThrottleMixin, mixins.ListModelMixin, mixins.RetrieveModelMixin, viewsets.GenericViewSet):
    """The current user's return requests."""

    permission_classes = [IsAuthenticated]
    lookup_field = "number"
    serializer_class = ReturnRequestSerializer
    parser_classes = [JSONParser, MultiPartParser, FormParser]
    filterset_fields = ("status",)
    write_throttle = ReturnThrottle

    def get_queryset(self):
        return requests_queryset().filter(user=self.request.user)

    def get_serializer_context(self) -> dict:
        return {**super().get_serializer_context(), "instructions": ReturnPolicy.load().instructions}

    def _detail(self, instance, message: str, http_status: int = status.HTTP_200_OK) -> Response:
        fresh = self.get_queryset().get(pk=instance.pk)
        return success_response(self.get_serializer(fresh).data, message, http_status)

    def create(self, request: Request) -> Response:
        serializer = ReturnCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        lines = [create.RequestedLine(row["order_item"], row["quantity"], row["reason"], row["note"]) for row in data["items"]]
        instance = create.create_return(
            request.user, data["order_number"], lines, note=data["note"], refund_iban=data["refund_iban"], refund_holder=data["refund_holder"],
            photos=request.FILES.getlist("photos"),
        )
        return self._detail(instance, messages.REQUEST_CREATED, status.HTTP_201_CREATED)

    def partial_update(self, request: Request, number: str | None = None) -> Response:
        serializer = ReturnDetailsSerializer(data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        instance = workflow.update_customer_details(
            self.get_object(), tracking_code=data.get("return_tracking_code"), refund_iban=data.get("refund_iban"), refund_holder=data.get("refund_holder"),
        )
        return self._detail(instance, messages.REQUEST_UPDATED)

    @action(detail=True, methods=["post"])
    def cancel(self, request: Request, number: str | None = None) -> Response:
        return self._detail(workflow.cancel_by_customer(self.get_object()), messages.REQUEST_CANCELLED)


class MyPhotoView(APIView):
    """Download a photo of the caller's own request."""

    permission_classes = [IsAuthenticated]

    def get(self, request: Request, photo_id: int) -> FileResponse:
        photo = ReturnPhoto.objects.filter(pk=photo_id, request__user=request.user).first()
        if photo is None:
            raise Http404
        return private_file_response(photo.file, photo.original_name)
