from rest_framework.routers import DefaultRouter

from apps.articles.views.admin import ArticleAdminViewSet
from apps.articles.views.public import ArticleViewSet

router = DefaultRouter()
router.register("articles", ArticleViewSet, basename="article")

admin_router = DefaultRouter()
admin_router.register("articles", ArticleAdminViewSet, basename="admin-article")

urlpatterns = router.urls
admin_urlpatterns = admin_router.urls
