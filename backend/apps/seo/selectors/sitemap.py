from django.db.models import QuerySet

from apps.articles.models import Article, ArticleStatus
from apps.brands.models import Brand
from apps.catalog.models import Category, Product
from apps.catalog.selectors.products import visible_q


def _entries(queryset: QuerySet) -> list[dict[str, object]]:
    return [{"slug": slug, "updated_at": updated_at} for slug, updated_at in queryset.order_by("pk").values_list("slug", "updated_at")]


def sitemap_entries() -> dict[str, list[dict[str, object]]]:
    """Slug + last change of every public page, in one light query per kind (no prices, images or pagination)."""
    return {
        "products": _entries(Product.objects.filter(visible_q())),
        "categories": _entries(Category.objects.filter(is_active=True)),
        "brands": _entries(Brand.objects.filter(is_active=True)),
        "articles": _entries(Article.objects.filter(status=ArticleStatus.PUBLISHED)),
    }
