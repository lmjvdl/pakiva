from django.urls import path
from rest_framework.routers import DefaultRouter

from apps.contact.views.contact import ContactChannelAdminViewSet, ContactPageAdminView, ContactPublicView

urlpatterns = [path("contact/", ContactPublicView.as_view(), name="contact")]

router = DefaultRouter()
router.register("contact-channels", ContactChannelAdminViewSet, basename="admin-contact-channel")
admin_urlpatterns = [path("contact/", ContactPageAdminView.as_view(), name="admin-contact"), *router.urls]
