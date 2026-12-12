from rest_framework import mixins, viewsets

from apps.buyerphotos.codenames import BUYER_PHOTO_MODERATE
from apps.buyerphotos.selectors.photos import admin_submissions
from apps.buyerphotos.serializers.photo import AdminSubmissionSerializer
from apps.common.moderation_api import ModerationActionsMixin
from apps.rbac.permissions import has_permission


class BuyerPhotoAdminViewSet(
    ModerationActionsMixin, mixins.ListModelMixin, mixins.RetrieveModelMixin, mixins.DestroyModelMixin, viewsets.GenericViewSet
):
    """Moderation queue of buyer photo batches: filter, approve/reject, delete."""

    serializer_class = AdminSubmissionSerializer
    permission_classes = [has_permission(BUYER_PHOTO_MODERATE)]
    filterset_fields = ("status", "product")
    search_fields = ("user__mobile", "product__title")
    ordering_fields = ("created_at",)

    def get_queryset(self):
        return admin_submissions()
