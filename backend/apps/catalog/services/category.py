from django.db import transaction

from apps.catalog.models import Category


@transaction.atomic
def refresh_category_path(category: Category) -> Category:
    """Recompute path/depth for a category and all of its descendants."""
    parent = category.parent
    new_path = f"{parent.path if parent else '/'}{category.pk}/"
    new_depth = parent.depth + 1 if parent else 0
    old_path = category.path
    if (old_path, category.depth) == (new_path, new_depth):
        return category
    category.path, category.depth = new_path, new_depth
    category.save(update_fields=["path", "depth"])
    if old_path:
        descendants = list(Category.objects.filter(path__startswith=old_path).exclude(pk=category.pk))
        for node in descendants:
            node.path = new_path + node.path[len(old_path):]
            node.depth = node.path.count("/") - 2
        Category.objects.bulk_update(descendants, ["path", "depth"])
    return category
