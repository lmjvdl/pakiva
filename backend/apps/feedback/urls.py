from django.urls import path
from rest_framework.routers import DefaultRouter

from apps.feedback.views.admin import FeedbackAdminViewSet
from apps.feedback.views.public import FeedbackCreateView, MyFeedbackView

urlpatterns = [
    path("", FeedbackCreateView.as_view(), name="feedback-create"),
    path("mine/", MyFeedbackView.as_view(), name="feedback-mine"),
]

admin_router = DefaultRouter()
admin_router.register("feedback", FeedbackAdminViewSet, basename="admin-feedback")
admin_urlpatterns = admin_router.urls
