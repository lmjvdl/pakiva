from django.http import Http404
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.generics import ListAPIView
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.comments.models import ArticleComment
from apps.comments.selectors import comments as selectors
from apps.comments.serializers.comment import CommentSerializer, CommentWriteSerializer, OwnCommentSerializer
from apps.comments.services import comments as service
from apps.common import messages
from apps.common.models import ModerationStatus
from apps.common.responses import success_response
from apps.common.throttles import WriteThrottleMixin


def _article(slug: str):
    article = selectors.published_article(slug)
    if article is None:
        raise Http404
    return article


class ArticleCommentsView(WriteThrottleMixin, ListAPIView):
    """GET: approved comments with replies. POST: comment or reply as the signed-in reader."""

    serializer_class = CommentSerializer

    def get_permissions(self):
        return [IsAuthenticated()] if self.request.method == "POST" else [AllowAny()]

    def get_queryset(self):
        return selectors.public_comments(_article(self.kwargs["slug"]))

    def post(self, request: Request, slug: str) -> Response:
        serializer = CommentWriteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        comment = service.add_comment(request.user, _article(slug), data["body"], data["parent"])
        message = messages.COMMENT_CREATED if comment.status == ModerationStatus.APPROVED else messages.COMMENT_CREATED_PENDING
        return success_response(OwnCommentSerializer(comment).data, message, status.HTTP_201_CREATED)


class MyArticleCommentsView(APIView):
    """The reader's comments that are still pending or were rejected (approved ones appear in the public list)."""

    permission_classes = [IsAuthenticated]

    def get(self, request: Request, slug: str) -> Response:
        mine = ArticleComment.objects.filter(user=request.user, article=_article(slug)).exclude(status=ModerationStatus.APPROVED)
        return success_response(OwnCommentSerializer(mine, many=True).data)


class CommentDetailView(WriteThrottleMixin, APIView):
    permission_classes = [IsAuthenticated]

    def delete(self, request: Request, pk: int) -> Response:
        get_object_or_404(ArticleComment, pk=pk, user=request.user, is_staff=False).delete()
        return success_response(None, messages.COMMENT_DELETED)
