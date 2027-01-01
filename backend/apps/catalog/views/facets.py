from django.db.models import QuerySet
from django.http import QueryDict
from rest_framework.decorators import action
from rest_framework.request import Request
from rest_framework.response import Response

from apps.catalog.filters import NormalizedSearchFilter
from apps.catalog.models import Product
from apps.catalog.selectors.facets import build_facets
from apps.common.responses import success_response

# Params that define the page itself; everything else is a filter the facets count around.
CONTEXT_PARAMS = ("category", "status", "is_active")


class FacetsActionMixin:
    """`GET facets/`: the filters available for the list, counted with the same params the list takes."""

    def facet_products(self, request: Request) -> QuerySet[Product]:
        """The list narrowed by its category, status and search only."""
        context = QueryDict(mutable=True)
        context.update({key: request.query_params[key] for key in CONTEXT_PARAMS if request.query_params.get(key)})
        filterset = self.filterset_class(context, queryset=self.get_queryset(), request=request)
        products = filterset.qs if filterset.is_valid() else self.get_queryset().none()
        return NormalizedSearchFilter().filter_queryset(request, products, self)

    @action(detail=False, methods=["get"], url_path="facets", pagination_class=None)
    def facets(self, request: Request) -> Response:
        return success_response(build_facets(self.facet_products(request), request.query_params))
