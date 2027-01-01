from decimal import Decimal, InvalidOperation

import django_filters
from django.db.models import Q, QuerySet
from rest_framework.filters import BaseFilterBackend, OrderingFilter, SearchFilter
from rest_framework.request import Request

from apps.catalog.models import AttributeDefinition, AttributeKind, Category, Product
from apps.catalog.selectors.products import in_stock_first
from apps.catalog.services.dsp_name import with_dsp
from apps.utils.helper_functions import normalize_persian, persian_digits

ATTR_PREFIX = "attr."


def in_category(queryset: QuerySet[Product], category: Category | None) -> QuerySet[Product]:
    """Products of a category and everything below it; none when the category does not exist."""
    return queryset.filter(category__path__startswith=category.path) if category else queryset.none()


class CharInFilter(django_filters.BaseInFilter, django_filters.CharFilter):
    """Comma-separated list filter."""


class ProductFilterSet(django_filters.FilterSet):
    """Standard product filters. Prices apply to the effective (discounted) price."""

    category = django_filters.CharFilter(method="filter_category")
    brand = CharInFilter(field_name="brand__slug", lookup_expr="in")
    min_price = django_filters.NumberFilter(field_name="final_price", lookup_expr="gte")
    max_price = django_filters.NumberFilter(field_name="final_price", lookup_expr="lte")
    in_stock = django_filters.BooleanFilter(method="filter_in_stock")
    has_discount = django_filters.BooleanFilter(field_name="is_discounted")
    is_featured = django_filters.BooleanFilter(field_name="is_featured")
    slugs = CharInFilter(field_name="slug", lookup_expr="in")
    color = CharInFilter(method="filter_color")

    class Meta:
        model = Product
        fields: list[str] = []

    def filter_category(self, queryset: QuerySet[Product], name: str, value: str) -> QuerySet[Product]:
        return in_category(queryset, Category.objects.filter(slug=value).first())

    def filter_color(self, queryset: QuerySet[Product], name: str, value: list[str]) -> QuerySet[Product]:
        """Products offered in any of the given color ids with units left."""
        ids = [int(item) for item in value if item.isdigit()]
        return queryset.filter(variants__color_id__in=ids, variants__stock__gt=0).distinct()

    def filter_in_stock(self, queryset: QuerySet[Product], name: str, value: bool) -> QuerySet[Product]:
        return queryset.filter(stock__gt=0) if value else queryset.filter(stock=0)


class StaffProductFilterSet(ProductFilterSet):
    """The storefront filters for staff lists, where the category is picked by id from the category tree."""

    def filter_category(self, queryset: QuerySet[Product], name: str, value: str) -> QuerySet[Product]:
        return in_category(queryset, Category.objects.filter(pk=value).first() if value.isdecimal() else None)


class AdminProductFilterSet(StaffProductFilterSet):
    class Meta:
        model = Product
        fields = {"is_active": ["exact"], "tracks_serials": ["exact"], "stock": ["lte", "gte"]}


class InStockFirstOrderingFilter(OrderingFilter):
    """Apply the chosen order inside two groups: available products, then sold-out ones."""

    def filter_queryset(self, request: Request, queryset: QuerySet[Product], view) -> QuerySet[Product]:
        # The id settles ties, so no product repeats or goes missing between pages.
        return queryset.order_by(in_stock_first(), *(self.get_ordering(request, queryset, view) or ()), "-id")


class NormalizedSearchFilter(SearchFilter):
    """Search that normalizes Persian/Arabic letters and finds a number however its digits were typed ("16" or "۱۶")."""

    def get_search_terms(self, request: Request) -> list[str]:
        """The words searched for; the Persian spelling of DSP finds the brand's English name."""
        return with_dsp(" ".join(super().get_search_terms(request))).split()

    def filter_queryset(self, request: Request, queryset: QuerySet[Product], view) -> QuerySet[Product]:
        lookups = [self.construct_search(str(field), queryset) for field in self.get_search_fields(view, request) or ()]
        terms = [normalize_persian(term) for term in self.get_search_terms(request)]
        if not lookups or not terms:
            return queryset
        condition = Q()
        for term in terms:
            condition &= Q.create([(lookup, text) for lookup in lookups for text in {term, persian_digits(term)}], connector=Q.OR)
        # Matching ids first keeps one row per product even when several of its variants match.
        return queryset.filter(pk__in=queryset.model.objects.filter(condition).values("pk"))


class AttributeFilterBackend(BaseFilterBackend):
    """Filter by dynamic attributes: attr.<slug>=a,b | attr.<slug>.min | attr.<slug>.max | attr.<slug>=true."""

    def filter_queryset(self, request: Request, queryset: QuerySet[Product], view) -> QuerySet[Product]:
        params = {k[len(ATTR_PREFIX):]: v for k, v in request.query_params.items() if k.startswith(ATTR_PREFIX)}
        if not params:
            return queryset
        slugs = {key.split(".")[0] for key in params}
        definitions = {d.slug: d for d in AttributeDefinition.objects.filter(slug__in=slugs)}
        for slug, definition in definitions.items():
            queryset = self._apply(queryset, definition, slug, params)
        unknown = slugs - definitions.keys()
        return queryset.none() if unknown else queryset

    def _apply(self, queryset: QuerySet[Product], definition: AttributeDefinition, slug: str, params: dict[str, str]) -> QuerySet[Product]:
        base = Q(attribute_values__attribute=definition)
        if definition.kind == AttributeKind.NUMBER:
            for suffix, lookup in (("min", "gte"), ("max", "lte")):
                raw = params.get(f"{slug}.{suffix}")
                if raw is not None:
                    try:
                        number = Decimal(raw)
                    except InvalidOperation:
                        return queryset.none()
                    queryset = queryset.filter(base, **{f"attribute_values__value_number__{lookup}": number})
            return queryset
        raw = params.get(slug)
        if raw is None:
            return queryset
        if definition.kind == AttributeKind.BOOLEAN:
            return queryset.filter(base, attribute_values__value_bool=raw.lower() in {"1", "true", "yes"})
        values = [normalize_persian(v) for v in raw.split(",") if v]
        field = "attribute_values__option__value__in" if definition.kind == AttributeKind.CHOICE else "attribute_values__value_text__in"
        return queryset.filter(base, **{field: values})
