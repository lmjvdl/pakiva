from django.db.models import Q, QuerySet

from apps.catalog.models import Category, Product
from apps.catalog.selectors.products import public_products
from apps.marketplace.models import Marketplace


def feed_products(marketplace: Marketplace) -> QuerySet[Product]:
    """Products this marketplace may list, honouring its stock and category rules."""
    queryset = public_products().prefetch_related("attribute_values__attribute", "attribute_values__option")
    if not marketplace.include_out_of_stock:
        queryset = queryset.filter(stock__gt=max(marketplace.min_stock - 1, 0))
    paths = list(marketplace.categories.values_list("path", flat=True))
    if paths:
        condition = Q()
        for path in paths:
            condition |= Q(category__path__startswith=path)
        queryset = queryset.filter(condition)
    return queryset.order_by("id")


def active_push_targets() -> QuerySet[Marketplace]:
    return Marketplace.objects.filter(is_active=True).exclude(push_url="")


def categories_for(product: Product) -> list[str]:
    """Category names from the root down to the product's category."""
    ids = [int(part) for part in product.category.path.strip("/").split("/") if part]
    by_id = {c.pk: c.name for c in Category.objects.filter(pk__in=ids)}
    return [by_id[i] for i in ids if i in by_id]
