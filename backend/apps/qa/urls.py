from django.urls import path
from rest_framework.routers import DefaultRouter

from apps.qa.views.admin import AnswerAdminViewSet, QuestionAdminViewSet
from apps.qa.views.public import (
    AnswerDetailView, AnswerVoteView, MyProductQnaView, ProductQuestionsView, QuestionAnswersView, QuestionDetailView,
)

urlpatterns = [
    path("products/<str:slug>/", ProductQuestionsView.as_view(), name="product-questions"),
    path("products/<str:slug>/mine/", MyProductQnaView.as_view(), name="my-product-qna"),
    path("questions/<int:pk>/", QuestionDetailView.as_view(), name="question-detail"),
    path("questions/<int:pk>/answers/", QuestionAnswersView.as_view(), name="question-answers"),
    path("answers/<int:pk>/", AnswerDetailView.as_view(), name="answer-detail"),
    path("answers/<int:pk>/vote/", AnswerVoteView.as_view(), name="answer-vote"),
]

admin_router = DefaultRouter()
admin_router.register("questions", QuestionAdminViewSet, basename="admin-question")
admin_router.register("answers", AnswerAdminViewSet, basename="admin-answer")
admin_urlpatterns = admin_router.urls
