from django.http import Http404
from rest_framework import status
from rest_framework.generics import ListAPIView
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common import messages
from apps.common.exceptions import DomainError
from apps.common.responses import success_response
from apps.common.throttles import SurveyThrottle, WriteThrottleMixin
from apps.surveys.models import Survey
from apps.surveys.selectors import surveys as selectors
from apps.surveys.serializers.survey import SubmitSerializer, SurveyDetailSerializer, SurveyListSerializer
from apps.surveys.services import responses as service


def _survey(slug: str) -> Survey:
    survey = selectors.public_surveys().filter(slug=slug).first()
    if survey is None:
        raise Http404
    return survey


def _results_visible(request: Request, survey: Survey) -> bool:
    """Results show once the survey ended, or to a participant right after they answered."""
    if not survey.show_results:
        return False
    return survey.has_ended or (request.user.is_authenticated and selectors.has_responded(request.user, survey))


class SurveyListView(ListAPIView):
    """Running and finished surveys."""

    permission_classes = [AllowAny]
    serializer_class = SurveyListSerializer
    pagination_class = None

    def get_queryset(self):
        return selectors.public_surveys()


class FeaturedSurveyView(APIView):
    """The poll promoted on the home page (null when none is running)."""

    permission_classes = [AllowAny]

    def get(self, request: Request) -> Response:
        survey = selectors.featured_survey()
        return success_response(SurveyDetailSerializer(survey).data if survey else None)


class SurveyDetailView(APIView):
    permission_classes = [AllowAny]

    def get(self, request: Request, slug: str) -> Response:
        return success_response(SurveyDetailSerializer(_survey(slug)).data)


class SurveyMineView(APIView):
    """Whether the current user already answered."""

    permission_classes = [IsAuthenticated]

    def get(self, request: Request, slug: str) -> Response:
        survey = _survey(slug)
        return success_response({"responded": selectors.has_responded(request.user, survey)})


class SurveyResultsView(APIView):
    permission_classes = [AllowAny]

    def get(self, request: Request, slug: str) -> Response:
        survey = _survey(slug)
        if not _results_visible(request, survey):
            raise DomainError(messages.SURVEY_RESULTS_HIDDEN, status.HTTP_403_FORBIDDEN)
        return success_response(selectors.survey_results(survey))


class SurveySubmitView(WriteThrottleMixin, APIView):
    permission_classes = [IsAuthenticated]
    write_throttle = SurveyThrottle

    def post(self, request: Request, slug: str) -> Response:
        survey = _survey(slug)
        serializer = SubmitSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        service.submit_response(survey, request.user, serializer.validated_data["answers"])
        results = selectors.survey_results(survey) if survey.show_results else None
        message = survey.thank_you_message or messages.SURVEY_SUBMITTED
        return success_response({"results": results}, message, status.HTTP_201_CREATED)
