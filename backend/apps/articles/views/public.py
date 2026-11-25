from rest_framework import viewsets
from rest_framework.filters import OrderingFilter, SearchFilter
from rest_framework.permissions import AllowAny

from apps.articles.models import Article, ArticleStatus
from apps.articles.serializers.article import ArticleDetailSerializer, ArticleListSerializer
from apps.utils.helper_functions import normalize_persian


class NormalizedSearch(SearchFilter):
    def get_search_terms(self, request):
        return [normalize_persian(term) for term in super().get_search_terms(request)]


class ArticleViewSet(viewsets.ReadOnlyModelViewSet):
    """Published articles."""

    permission_classes = [AllowAny]
    lookup_field = "slug"
    filter_backends = [NormalizedSearch, OrderingFilter]
    search_fields = ("title", "excerpt")
    ordering_fields = ("published_at",)

    def get_queryset(self):
        queryset = Article.objects.filter(status=ArticleStatus.PUBLISHED).prefetch_related("related_products")
        tag = self.request.query_params.get("tag")
        if tag and self.action == "list":
            queryset = queryset.filter(tags__contains=tag)
        return queryset

    def get_serializer_class(self):
        return ArticleDetailSerializer if self.action == "retrieve" else ArticleListSerializer
