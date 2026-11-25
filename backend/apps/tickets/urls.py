from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.tickets.views.admin import AdminTicketViewSet, DepartmentAdminViewSet
from apps.tickets.views.attachments import AdminAttachmentView, CustomerAttachmentView
from apps.tickets.views.customer import DepartmentListView, TicketSummaryView, TicketViewSet

router = DefaultRouter()
router.register("tickets", TicketViewSet, basename="ticket")

urlpatterns = [
    path("departments/", DepartmentListView.as_view(), name="ticket-departments"),
    path("summary/", TicketSummaryView.as_view(), name="ticket-summary"),
    path("attachments/<int:attachment_id>/", CustomerAttachmentView.as_view(), name="ticket-attachment"),
    path("", include(router.urls)),
]

admin_router = DefaultRouter()
admin_router.register("tickets", AdminTicketViewSet, basename="admin-ticket")
admin_router.register("departments", DepartmentAdminViewSet, basename="admin-department")
admin_urlpatterns = [path("attachments/<int:attachment_id>/", AdminAttachmentView.as_view(), name="admin-ticket-attachment"), *admin_router.urls]
