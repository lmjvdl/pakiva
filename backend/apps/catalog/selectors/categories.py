from typing import Any

from django.core.cache import cache
from django.db.models import QuerySet

from apps.catalog.models import Category


def active_categories() -> QuerySet[Category]:
    """Categories visible in the storefront."""
    return Category.objects.filter(is_active=True)


def build_tree(categories: list[Category]) -> list[dict[str, Any]]:
    """Nest a flat, ordered category list into a tree (single query, O(n))."""
    nodes: dict[int, dict[str, Any]] = {
        c.pk: {"id": c.pk, "name": c.name, "slug": c.slug, "icon": c.icon.url if c.icon else None,
               "image": c.image.url if c.image else None, "depth": c.depth, "is_active": c.is_active, "children": []}
        for c in categories
    }
    roots: list[dict[str, Any]] = []
    for category in categories:
        node = nodes[category.pk]
        if category.parent_id is None:
            roots.append(node)
        elif category.parent_id in nodes:
            nodes[category.parent_id]["children"].append(node)
        # else: parent is hidden (inactive), so this subtree is hidden too
    return roots


TREE_CACHE_KEY = "catalog:category-tree:active"
TREE_CACHE_SECONDS = 300


def category_tree(only_active: bool = True) -> list[dict[str, Any]]:
    """Full category tree; the public (active-only) tree is cached and invalidated on any category change."""

    def build() -> list[dict[str, Any]]:
        queryset = active_categories() if only_active else Category.objects.all()
        return build_tree(list(queryset.order_by("depth", "sort_order", "name")))

    return cache.get_or_set(TREE_CACHE_KEY, build, TREE_CACHE_SECONDS) if only_active else build()


def invalidate_category_tree() -> None:
    cache.delete(TREE_CACHE_KEY)


def breadcrumbs(category: Category) -> list[dict[str, str]]:
    """Ancestors plus the category itself, root first."""
    ids = [int(part) for part in category.path.strip("/").split("/") if part]
    by_id = {c.pk: c for c in Category.objects.filter(pk__in=ids)}
    return [{"name": by_id[i].name, "slug": by_id[i].slug} for i in ids if i in by_id]
