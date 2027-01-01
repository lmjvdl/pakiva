import django_filters
from django.db.models import F, QuerySet

from apps.catalog.filters import StaffProductFilterSet
from apps.catalog.models import Product
from apps.inventory.models import StockMovement

STATUS_CHOICES = (("out", "ناموجود"), ("low", "کم‌موجودی"), ("ok", "موجود"))


class StockFilter(StaffProductFilterSet):
    status = django_filters.ChoiceFilter(choices=STATUS_CHOICES, method="filter_status")

    class Meta:
        model = Product
        fields = ("is_active",)

    def filter_status(self, queryset: QuerySet[Product], name: str, value: str) -> QuerySet[Product]:
        if value == "out":
            return queryset.filter(stock=0)
        if value == "low":
            return queryset.filter(stock__gt=0, stock__lte=F("low_level"))
        return queryset.filter(stock__gt=F("low_level"))


class MovementFilter(django_filters.FilterSet):
    date_from = django_filters.DateFilter(field_name="created_at", lookup_expr="date__gte")
    date_to = django_filters.DateFilter(field_name="created_at", lookup_expr="date__lte")
    kind = django_filters.BaseInFilter(field_name="kind")

    class Meta:
        model = StockMovement
        fields = ("product", "variant", "actor", "reference")
