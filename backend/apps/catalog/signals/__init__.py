from django.db.models.signals import post_delete, post_save
from django.dispatch import receiver

from apps.catalog.models import Category
from apps.catalog.selectors.categories import invalidate_category_tree


@receiver([post_save, post_delete], sender=Category)
def drop_cached_tree(sender, **kwargs) -> None:
    """Any category change (including path updates) invalidates the cached public tree."""
    invalidate_category_tree()
