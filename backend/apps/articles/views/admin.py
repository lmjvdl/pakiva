from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.request import Request
from rest_framework.response import Response

from apps.articles.codenames import ARTICLE_MANAGE, ARTICLE_VIEW
from apps.articles.models import Article, ArticleStatus
from apps.articles.serializers.article import ArticleAdminSerializer, PreviewSerializer
from apps.articles.services import articles as service
from apps.common import messages
from apps.common.responses import success_response
from apps.rbac.mixins import PermissionByActionMixin
from apps.rbac.permissions import has_permission


class ArticleAdminViewSet(PermissionByActionMixin, viewsets.ModelViewSet):
    """Admin article CRUD, JSX upload, preview and publish toggles."""

    queryset = Article.objects.prefetch_related("related_products")
    serializer_class = ArticleAdminSerializer
    parser_classes = [MultiPartParser, FormParser, JSONParser]
    filterset_fields = ("status",)
    search_fields = ("title", "slug")
    permission_classes = [has_permission(ARTICLE_MANAGE)]
    permission_map = {"list": [has_permission(ARTICLE_VIEW)], "retrieve": [has_permission(ARTICLE_VIEW)]}

    def _respond(self, article: Article, message: str) -> Response:
        return success_response(self.get_serializer(article).data, message)

    @action(detail=False, methods=["post"])
    def preview(self, request: Request) -> Response:
        """Validate JSX and return the tree without saving."""
        serializer = PreviewSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        tree = service.compile_source(serializer.validated_data["source"])
        return success_response({"content": tree, "reading_minutes": service.reading_minutes(tree)}, messages.ARTICLE_VALID)

    @action(detail=True, methods=["post"])
    def publish(self, request: Request, pk: str | None = None) -> Response:
        return self._respond(service.set_status(self.get_object(), ArticleStatus.PUBLISHED), messages.ARTICLE_PUBLISHED)

    @action(detail=True, methods=["post"])
    def unpublish(self, request: Request, pk: str | None = None) -> Response:
        return self._respond(service.set_status(self.get_object(), ArticleStatus.DRAFT), messages.ARTICLE_UNPUBLISHED)
