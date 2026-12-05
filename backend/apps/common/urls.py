from django.urls import path

from apps.common.views import HealthView, PresencePingView

urlpatterns = [
    path("health/", HealthView.as_view(), name="health"),
    path("presence/ping/", PresencePingView.as_view(), name="presence-ping"),
]
