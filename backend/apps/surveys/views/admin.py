from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.request import Request
from rest_framework.response import Response

from apps.common import messages
from apps.common.responses import success_response
from apps.rbac.permissions import has_permission
from apps.reports.services.csv_export import csv_response
from apps.surveys.codenames import SURVEY_MANAGE
from apps.surveys.selectors import surveys as selectors
from apps.surveys.serializers.survey import AdminSurveyDetailSerializer, AdminSurveyListSerializer, SurveyWriteSerializer
from apps.surveys.services import builder


class SurveyAdminViewSet(viewsets.ModelViewSet):
    """Survey builder (questions and options are saved together), results and CSV export."""

    permission_classes = [has_permission(SURVEY_MANAGE)]
    filterset_fields = ("is_active", "is_featured")
    search_fields = ("title", "slug")

    def get_queryset(self):
        return selectors.admin_surveys().prefetch_related("questions__options")

    def get_serializer_class(self):
        return AdminSurveyListSerializer if self.action == "list" else AdminSurveyDetailSerializer

    def _saved(self, survey_id: int, message: str, http_status: int = status.HTTP_200_OK) -> Response:
        fresh = self.get_queryset().get(pk=survey_id)
        return success_response(AdminSurveyDetailSerializer(fresh).data, message, http_status)

    def create(self, request: Request, *args, **kwargs) -> Response:
        serializer = SurveyWriteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        survey = builder.save_survey(None, serializer.validated_data)
        return self._saved(survey.pk, messages.SURVEY_SAVED, status.HTTP_201_CREATED)

    def update(self, request: Request, *args, **kwargs) -> Response:
        survey = self.get_object()
        serializer = SurveyWriteSerializer(data=request.data, context={"survey": survey}, partial=kwargs.get("partial", False))
        serializer.is_valid(raise_exception=True)
        return self._saved(builder.save_survey(survey, serializer.validated_data).pk, messages.SURVEY_SAVED)

    @action(detail=True, methods=["get"])
    def results(self, request: Request, pk: str | None = None) -> Response:
        return success_response(selectors.survey_results(self.get_object(), include_text=True))

    @action(detail=True, methods=["get"])
    def export(self, request: Request, pk: str | None = None) -> Response:
        survey = self.get_object()
        columns, rows = selectors.export_rows(survey)
        return csv_response(f"survey-{survey.pk}", columns, rows)
