from rest_framework import mixins, viewsets
from rest_framework.decorators import action
from rest_framework.request import Request
from rest_framework.response import Response

from apps.comments.codenames import COMMENT_MODERATE
from apps.comments.selectors.comments import admin_comments
from apps.comments.serializers.comment import AdminCommentSerializer, CommentWriteSerializer
from apps.comments.services import comments as service
from apps.common import messages
from apps.common.moderation_api import ModerationActionsMixin
from apps.common.responses import success_response
from apps.rbac.permissions import has_permission


class CommentAdminViewSet(
    ModerationActionsMixin, mixins.ListModelMixin, mixins.RetrieveModelMixin, mixins.DestroyModelMixin, viewsets.GenericViewSet
):
    """Moderation queue for article comments; staff can reply publicly."""

    serializer_class = AdminCommentSerializer
    permission_classes = [has_permission(COMMENT_MODERATE)]
    filterset_fields = ("status", "article", "is_staff")
    search_fields = ("body", "user__mobile", "article__title")
    ordering_fields = ("created_at",)

    def get_queryset(self):
        return admin_comments()

    @action(detail=True, methods=["post"])
    def reply(self, request: Request, pk: str | None = None) -> Response:
        serializer = CommentWriteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        reply = service.add_staff_reply(request.user, self.get_object(), serializer.validated_data["body"])
        return success_response(self.get_serializer(reply).data, messages.COMMENT_STAFF_REPLIED)
