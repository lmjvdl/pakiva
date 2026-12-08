from django.urls import path
from rest_framework.routers import DefaultRouter

from apps.comments.views.admin import CommentAdminViewSet
from apps.comments.views.public import ArticleCommentsView, CommentDetailView, MyArticleCommentsView

urlpatterns = [
    path("articles/<str:slug>/", ArticleCommentsView.as_view(), name="article-comments"),
    path("articles/<str:slug>/mine/", MyArticleCommentsView.as_view(), name="my-article-comments"),
    path("<int:pk>/", CommentDetailView.as_view(), name="comment-detail"),
]

admin_router = DefaultRouter()
admin_router.register("comments", CommentAdminViewSet, basename="admin-comment")
admin_urlpatterns = admin_router.urls
