from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.generics import ListAPIView
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.catalog.models import Product
from apps.common import messages
from apps.common.models import ModerationStatus
from apps.common.responses import success_response
from apps.common.throttles import WriteThrottleMixin
from apps.qa.models import Answer, Question
from apps.qa.selectors import questions as selectors
from apps.qa.serializers.question import (
    AnswerWriteSerializer, OwnAnswerSerializer, OwnQuestionSerializer, QuestionSerializer, QuestionWriteSerializer,
)
from apps.qa.services import questions as service
from apps.reviews.serializers.review import VoteSerializer


def _product(slug: str) -> Product:
    return get_object_or_404(Product, slug=slug, is_active=True)


class ProductQuestionsView(WriteThrottleMixin, ListAPIView):
    """GET: approved questions with answers. POST: ask a question."""

    serializer_class = QuestionSerializer

    def get_permissions(self):
        return [IsAuthenticated()] if self.request.method == "POST" else [AllowAny()]

    def get_queryset(self):
        return selectors.public_questions(_product(self.kwargs["slug"]))

    def post(self, request: Request, slug: str) -> Response:
        serializer = QuestionWriteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        question = service.ask_question(request.user, _product(slug), serializer.validated_data["body"])
        message = messages.QUESTION_CREATED if question.status == ModerationStatus.APPROVED else messages.QUESTION_CREATED_PENDING
        return success_response(OwnQuestionSerializer(question).data, message, status.HTTP_201_CREATED)


class MyProductQnaView(APIView):
    """The current user's pending/rejected items on a product plus their votes."""

    permission_classes = [IsAuthenticated]

    def get(self, request: Request, slug: str) -> Response:
        product = _product(slug)
        mine = Question.objects.filter(user=request.user, product=product).exclude(status=ModerationStatus.APPROVED)
        return success_response({
            "questions": OwnQuestionSerializer(mine, many=True).data,
            "voted_ids": selectors.voted_answer_ids(request.user, product),
        })


class QuestionAnswersView(WriteThrottleMixin, APIView):
    """Answer a published question."""

    permission_classes = [IsAuthenticated]

    def post(self, request: Request, pk: int) -> Response:
        serializer = AnswerWriteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        question = get_object_or_404(Question.objects.select_related("product"), pk=pk)
        answer = service.post_answer(request.user, question, serializer.validated_data["body"])
        message = messages.ANSWER_CREATED if answer.status == ModerationStatus.APPROVED else messages.ANSWER_CREATED_PENDING
        return success_response(OwnAnswerSerializer(answer).data, message, status.HTTP_201_CREATED)


class QuestionDetailView(WriteThrottleMixin, APIView):
    """Delete the user's own question."""

    permission_classes = [IsAuthenticated]

    def delete(self, request: Request, pk: int) -> Response:
        get_object_or_404(Question, pk=pk, user=request.user).delete()
        return success_response(None, messages.QUESTION_DELETED)


class AnswerDetailView(WriteThrottleMixin, APIView):
    """Delete the user's own answer."""

    permission_classes = [IsAuthenticated]

    def delete(self, request: Request, pk: int) -> Response:
        get_object_or_404(Answer, pk=pk, user=request.user, is_staff=False).delete()
        return success_response(None, messages.ANSWER_DELETED)


class AnswerVoteView(WriteThrottleMixin, APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request: Request, pk: int) -> Response:
        serializer = VoteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        answer = get_object_or_404(Answer, pk=pk)
        helpful = serializer.validated_data["helpful"]
        service.set_helpful(answer, request.user, helpful)
        message = messages.ANSWER_VOTED if helpful else messages.ANSWER_VOTE_REMOVED
        return success_response({"helpful_count": answer.helpful_count, "helpful": helpful}, message)
