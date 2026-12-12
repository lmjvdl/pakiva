from django.urls import path
from rest_framework.routers import DefaultRouter

from apps.buyerphotos.views.admin import BuyerPhotoAdminViewSet
from apps.buyerphotos.views.public import BuyerPhotoSubmissionDetailView, MyBuyerPhotosView, ProductBuyerPhotosView

urlpatterns = [
    path("products/<str:slug>/", ProductBuyerPhotosView.as_view(), name="product-buyer-photos"),
    path("products/<str:slug>/mine/", MyBuyerPhotosView.as_view(), name="my-buyer-photos"),
    path("<int:pk>/", BuyerPhotoSubmissionDetailView.as_view(), name="buyer-photo-detail"),
]

admin_router = DefaultRouter()
admin_router.register("buyer-photos", BuyerPhotoAdminViewSet, basename="admin-buyer-photo")
admin_urlpatterns = admin_router.urls
