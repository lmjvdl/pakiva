from django.http import FileResponse, Http404
from rest_framework import mixins, viewsets
from rest_framework.decorators import action
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.files import private_file_response
from apps.common.responses import success_response
from apps.rbac.mixins import PermissionByActionMixin
from apps.rbac.permissions import has_permission
from apps.returns import messages
from apps.returns.codenames import RETURN_MANAGE, RETURN_SETTINGS, RETURN_VIEW
from apps.returns.models import ReturnPhoto, ReturnPolicy, ReturnReason
from apps.returns.selectors.requests import requests_queryset
from apps.returns.serializers.policy import ReturnPolicySerializer, ReturnReasonAdminSerializer
from apps.returns.serializers.request import (
    AdminNoteSerializer, InspectionSerializer, RefundSerializer, ResponseSerializer, ReturnRequestAdminSerializer,
)
from apps.returns.services import workflow

MANAGE_ACTIONS = ("approve", "reject", "receive", "refund", "note")


class ReturnAdminViewSet(PermissionByActionMixin, mixins.ListModelMixin, mixins.RetrieveModelMixin, viewsets.GenericViewSet):
    """Staff queue of return requests and the steps that move one through to a refund."""

    serializer_class = ReturnRequestAdminSerializer
    permission_classes = [has_permission(RETURN_VIEW)]
    permission_map = {name: [has_permission(RETURN_MANAGE)] for name in MANAGE_ACTIONS}
    filterset_fields = ("status",)
    search_fields = ("number", "order__number", "user__mobile", "order__receiver_name")
    ordering_fields = ("created_at", "refund_amount")

    def get_queryset(self):
        return requests_queryset()

    def get_serializer_context(self) -> dict:
        return {**super().get_serializer_context(), "staff": True}

    def _respond(self, instance, message: str) -> Response:
        return success_response(self.get_serializer(self.get_queryset().get(pk=instance.pk)).data, message)

    @action(detail=True, methods=["post"])
    def approve(self, request: Request, pk: str | None = None) -> Response:
        data = self._validated(ResponseSerializer, request)
        return self._respond(workflow.approve(self.get_object(), data["response"]), messages.APPROVED)

    @action(detail=True, methods=["post"])
    def reject(self, request: Request, pk: str | None = None) -> Response:
        data = self._validated(ResponseSerializer, request)
        return self._respond(workflow.reject(self.get_object(), data["response"]), messages.REJECTED)

    @action(detail=True, methods=["post"])
    def receive(self, request: Request, pk: str | None = None) -> Response:
        data = self._validated(InspectionSerializer, request)
        checks = [workflow.Inspection(row["id"], row["accepted_quantity"], row["restock_quantity"], row["note"]) for row in data["items"]]
        instance = workflow.receive(self.get_object(), checks, response=data["response"], actor=request.user)
        return self._respond(instance, messages.RECEIVED_ALL_REJECTED if instance.status == "rejected" else messages.RECEIVED)

    @action(detail=True, methods=["post"])
    def refund(self, request: Request, pk: str | None = None) -> Response:
        data = self._validated(RefundSerializer, request)
        instance = workflow.refund(self.get_object(), adjustment=data["adjustment"], adjustment_note=data["adjustment_note"], reference=data["reference"])
        return self._respond(instance, messages.REFUNDED)

    @action(detail=True, methods=["patch"])
    def note(self, request: Request, pk: str | None = None) -> Response:
        data = self._validated(AdminNoteSerializer, request)
        return self._respond(workflow.save_admin_note(self.get_object(), data["admin_note"]), messages.NOTE_SAVED)

    @staticmethod
    def _validated(serializer_class, request: Request) -> dict:
        serializer = serializer_class(data=request.data)
        serializer.is_valid(raise_exception=True)
        return serializer.validated_data


class AdminPhotoView(APIView):
    """Staff download of a request photo."""

    permission_classes = [has_permission(RETURN_VIEW)]

    def get(self, request: Request, photo_id: int) -> FileResponse:
        photo = ReturnPhoto.objects.filter(pk=photo_id).first()
        if photo is None:
            raise Http404
        return private_file_response(photo.file, photo.original_name)


class ReturnPolicyAdminView(APIView):
    """Read and update the return rules."""

    permission_classes = [has_permission(RETURN_SETTINGS)]

    def get(self, request: Request) -> Response:
        return success_response(ReturnPolicySerializer(ReturnPolicy.load()).data)

    def put(self, request: Request) -> Response:
        serializer = ReturnPolicySerializer(ReturnPolicy.load(), data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return success_response(serializer.data, messages.POLICY_SAVED)


class ReturnReasonAdminViewSet(viewsets.ModelViewSet):
    """Reasons offered to customers (an old reason can be deleted: requests keep their own snapshot)."""

    queryset = ReturnReason.objects.all()
    serializer_class = ReturnReasonAdminSerializer
    permission_classes = [has_permission(RETURN_SETTINGS)]
    pagination_class = None
