from rest_framework import serializers
from rest_framework.decorators import action
from rest_framework.request import Request
from rest_framework.response import Response

from apps.common import messages
from apps.common.exceptions import DomainError
from apps.common.models import ModerationStatus
from apps.common.moderation import moderate, status_counts
from apps.common.responses import success_response


class ModerationSerializer(serializers.Serializer):
    """Staff decision on a pending item."""

    status = serializers.ChoiceField(choices=[ModerationStatus.APPROVED, ModerationStatus.REJECTED])
    reason = serializers.CharField(required=False, allow_blank=True, max_length=300, default="")


class ModerationActionsMixin:
    """Admin ViewSet mixin adding `moderate` and `stats` actions for moderated models."""

    def _moderated(self, request: Request, item) -> Response:
        serializer = self.get_serializer(item)
        return success_response(serializer.data, messages.MODERATION_DONE[item.status])

    @action(detail=True, methods=["post"], url_path="moderate")
    def moderate_item(self, request: Request, pk: str | None = None) -> Response:
        serializer = ModerationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        status, reason = serializer.validated_data["status"], serializer.validated_data["reason"].strip()
        if status == ModerationStatus.REJECTED and not reason:
            raise DomainError(messages.MODERATION_REASON_REQUIRED)
        return self._moderated(request, moderate(self.get_object(), status, reason))

    @action(detail=False, methods=["get"], url_path="stats")
    def stats(self, request: Request) -> Response:
        return success_response(status_counts(self.get_queryset().model.objects.all()))
