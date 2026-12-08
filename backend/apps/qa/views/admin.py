from django.db.models import Q
from rest_framework import mixins, viewsets
from rest_framework.decorators import action
from rest_framework.request import Request
from rest_framework.response import Response

from apps.common import messages
from apps.common.moderation import moderate
from apps.common.moderation_api import ModerationActionsMixin, ModerationSerializer
from apps.common.responses import success_response
from apps.common.exceptions import DomainError
from apps.common.models import ModerationStatus
from apps.qa.codenames import QA_MODERATE
from apps.qa.models import Answer
from apps.qa.selectors.questions import admin_answers, admin_questions
from apps.qa.serializers.question import AdminAnswerSerializer, AdminQuestionSerializer, AnswerWriteSerializer
from apps.qa.services import questions as service
from apps.rbac.permissions import has_permission


class QuestionAdminViewSet(
    ModerationActionsMixin, mixins.ListModelMixin, mixins.RetrieveModelMixin, mixins.DestroyModelMixin, viewsets.GenericViewSet
):
    """Question queue with each question's answers; staff can answer officially."""

    serializer_class = AdminQuestionSerializer
    permission_classes = [has_permission(QA_MODERATE)]
    filterset_fields = ("status", "product")
    search_fields = ("body", "user__mobile", "product__title")
    ordering_fields = ("created_at",)

    def get_queryset(self):
        queryset = admin_questions()
        if self.request.query_params.get("needs_attention") == "true":
            queryset = queryset.filter(Q(answers_total=0) | Q(pending_answers__gt=0))
        return queryset

    @action(detail=True, methods=["post"])
    def answer(self, request: Request, pk: str | None = None) -> Response:
        serializer = AnswerWriteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        question = self.get_object()
        service.post_staff_answer(request.user, question, serializer.validated_data["body"])
        return success_response(self.get_serializer(admin_questions().get(pk=question.pk)).data, messages.ANSWER_STAFF_CREATED)


class AnswerAdminViewSet(mixins.DestroyModelMixin, viewsets.GenericViewSet):
    """Moderate or delete individual answers."""

    serializer_class = AdminAnswerSerializer
    permission_classes = [has_permission(QA_MODERATE)]

    def get_queryset(self):
        return admin_answers()

    @action(detail=True, methods=["post"], url_path="moderate")
    def moderate_item(self, request: Request, pk: str | None = None) -> Response:
        serializer = ModerationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        status, reason = serializer.validated_data["status"], serializer.validated_data["reason"].strip()
        if status == ModerationStatus.REJECTED and not reason:
            raise DomainError(messages.MODERATION_REASON_REQUIRED)
        answer: Answer = moderate(self.get_object(), status, reason)
        return success_response(self.get_serializer(answer).data, messages.MODERATION_DONE[status])
