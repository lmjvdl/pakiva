from rest_framework import status
from rest_framework.generics import ListAPIView
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common import messages
from apps.common.responses import success_response
from apps.common.throttles import FeedbackThrottle
from apps.feedback.selectors.feedback import user_feedback
from apps.feedback.serializers.feedback import FeedbackCreateSerializer, FeedbackSerializer
from apps.feedback.services import feedback as service


class FeedbackCreateView(APIView):
    """Send a criticism or suggestion (guests allowed). A filled honeypot field is silently dropped."""

    permission_classes = [AllowAny]
    throttle_classes = [FeedbackThrottle]

    def post(self, request: Request) -> Response:
        serializer = FeedbackCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        if data.get("website"):
            return success_response(None, messages.FEEDBACK_CREATED, status.HTTP_201_CREATED)
        user = request.user if request.user.is_authenticated else None
        feedback = service.submit_feedback(user, data)
        return success_response({"code": feedback.code}, messages.FEEDBACK_CREATED, status.HTTP_201_CREATED)


class MyFeedbackView(ListAPIView):
    """The signed-in user's own submissions and the store's answers."""

    permission_classes = [IsAuthenticated]
    serializer_class = FeedbackSerializer

    def get_queryset(self):
        return user_feedback(self.request.user)
