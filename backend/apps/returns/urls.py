from django.urls import path
from rest_framework.routers import DefaultRouter

from apps.returns.views.admin import AdminPhotoView, ReturnAdminViewSet, ReturnPolicyAdminView, ReturnReasonAdminViewSet
from apps.returns.views.customer import MyPhotoView, MyReturnViewSet, ReturnPolicyView

router = DefaultRouter()
router.register("requests", MyReturnViewSet, basename="return-request")

urlpatterns = [
    path("policy/", ReturnPolicyView.as_view(), name="return-policy"),
    path("photos/<int:photo_id>/", MyPhotoView.as_view(), name="return-photo"),
    *router.urls,
]

admin_router = DefaultRouter()
admin_router.register("requests", ReturnAdminViewSet, basename="admin-return-request")
admin_router.register("reasons", ReturnReasonAdminViewSet, basename="admin-return-reason")
admin_urlpatterns = [
    path("policy/", ReturnPolicyAdminView.as_view(), name="admin-return-policy"),
    path("photos/<int:photo_id>/", AdminPhotoView.as_view(), name="admin-return-photo"),
    *admin_router.urls,
]
