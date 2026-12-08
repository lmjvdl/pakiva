from rest_framework import mixins, viewsets
from rest_framework.decorators import action
from rest_framework.request import Request
from rest_framework.response import Response

from apps.common import messages
from apps.common.responses import success_response
from apps.feedback.codenames import FEEDBACK_MANAGE
from apps.feedback.selectors.feedback import admin_feedback, feedback_stats
from apps.feedback.serializers.feedback import AdminFeedbackSerializer, AdminFeedbackUpdateSerializer
from apps.feedback.services import feedback as service
from apps.rbac.permissions import has_permission
from apps.reports.services.csv_export import csv_response

EXPORT_COLUMNS = [
    {"key": "code", "label": "کد پیگیری"}, {"key": "created_at", "label": "تاریخ"}, {"key": "kind_label", "label": "نوع"},
    {"key": "topic_label", "label": "موضوع"}, {"key": "message", "label": "متن"}, {"key": "satisfaction", "label": "رضایت"},
    {"key": "name", "label": "نام"}, {"key": "mobile", "label": "موبایل"}, {"key": "email", "label": "ایمیل"},
    {"key": "status_label", "label": "وضعیت"},
]


class FeedbackAdminViewSet(
    mixins.ListModelMixin, mixins.RetrieveModelMixin, mixins.DestroyModelMixin, viewsets.GenericViewSet
):
    """Inbox for criticisms and suggestions: triage, internal note, public answer, CSV export."""

    serializer_class = AdminFeedbackSerializer
    permission_classes = [has_permission(FEEDBACK_MANAGE)]
    filterset_fields = ("status", "kind", "topic")
    search_fields = ("code", "message", "name", "mobile", "email")
    ordering_fields = ("created_at", "satisfaction")

    def get_queryset(self):
        return admin_feedback()

    @action(detail=True, methods=["patch"], url_path="manage")
    def manage(self, request: Request, pk: str | None = None) -> Response:
        serializer = AdminFeedbackUpdateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        feedback = service.update_feedback(self.get_object(), serializer.validated_data)
        return success_response(self.get_serializer(feedback).data, messages.FEEDBACK_UPDATED)

    @action(detail=False, methods=["get"])
    def stats(self, request: Request) -> Response:
        return success_response(feedback_stats())

    @action(detail=False, methods=["get"])
    def export(self, request: Request) -> Response:
        rows = self.filter_queryset(self.get_queryset())
        return csv_response("feedback", EXPORT_COLUMNS, [self.get_serializer(row).data for row in rows])
