from django.urls import path
from rest_framework.routers import DefaultRouter

from apps.surveys.views.admin import SurveyAdminViewSet
from apps.surveys.views.public import (
    FeaturedSurveyView, SurveyDetailView, SurveyListView, SurveyMineView, SurveyResultsView, SurveySubmitView,
)

urlpatterns = [
    path("", SurveyListView.as_view(), name="survey-list"),
    path("featured/", FeaturedSurveyView.as_view(), name="survey-featured"),
    path("<str:slug>/", SurveyDetailView.as_view(), name="survey-detail"),
    path("<str:slug>/mine/", SurveyMineView.as_view(), name="survey-mine"),
    path("<str:slug>/results/", SurveyResultsView.as_view(), name="survey-results"),
    path("<str:slug>/submit/", SurveySubmitView.as_view(), name="survey-submit"),
]

admin_router = DefaultRouter()
admin_router.register("surveys", SurveyAdminViewSet, basename="admin-survey")
admin_urlpatterns = admin_router.urls
