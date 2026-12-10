from django.urls import re_path

from apps.common.consumers import AdminEventsConsumer

websocket_urlpatterns = [
    re_path(r"^ws/admin/events/$", AdminEventsConsumer.as_asgi()),
]
