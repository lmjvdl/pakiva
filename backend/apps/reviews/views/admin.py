from rest_framework import mixins, viewsets
from rest_framework.decorators import action
from rest_framework.request import Request
from rest_framework.response import Response

from apps.common import messages
from apps.common.moderation_api import ModerationActionsMixin
from apps.common.responses import success_response
from apps.rbac.permissions import has_permission
from apps.reviews.codenames import REVIEW_MODERATE
from apps.reviews.selectors.reviews import admin_reviews
from apps.reviews.serializers.review import AdminReviewSerializer, ReplySerializer
from apps.reviews.services import reviews as service


class ReviewAdminViewSet(
    ModerationActionsMixin, mixins.ListModelMixin, mixins.RetrieveModelMixin, mixins.DestroyModelMixin, viewsets.GenericViewSet
):
    """Moderation queue: filter, approve/reject, reply as the store, delete."""

    serializer_class = AdminReviewSerializer
    permission_classes = [has_permission(REVIEW_MODERATE)]
    filterset_fields = ("status", "rating", "product", "is_verified_purchase")
    search_fields = ("title", "body", "user__mobile", "product__title")
    ordering_fields = ("created_at", "rating", "helpful_count")

    def get_queryset(self):
        return admin_reviews()

    @action(detail=True, methods=["post"])
    def reply(self, request: Request, pk: str | None = None) -> Response:
        serializer = ReplySerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        text = serializer.validated_data["reply"]
        review = service.set_reply(self.get_object(), text)
        return success_response(self.get_serializer(review).data, messages.REVIEW_REPLIED if text else messages.REVIEW_REPLY_REMOVED)
