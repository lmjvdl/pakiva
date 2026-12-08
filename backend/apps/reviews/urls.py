from django.urls import path
from rest_framework.routers import DefaultRouter

from apps.reviews.views.admin import ReviewAdminViewSet
from apps.reviews.views.public import (
    MyProductReviewView, ProductRatingSummaryView, ProductReviewsView, ReviewDetailView, ReviewVoteView,
)

urlpatterns = [
    path("products/<str:slug>/", ProductReviewsView.as_view(), name="product-reviews"),
    path("products/<str:slug>/summary/", ProductRatingSummaryView.as_view(), name="product-rating-summary"),
    path("products/<str:slug>/mine/", MyProductReviewView.as_view(), name="my-product-review"),
    path("<int:pk>/", ReviewDetailView.as_view(), name="review-detail"),
    path("<int:pk>/vote/", ReviewVoteView.as_view(), name="review-vote"),
]

admin_router = DefaultRouter()
admin_router.register("reviews", ReviewAdminViewSet, basename="admin-review")
admin_urlpatterns = admin_router.urls
