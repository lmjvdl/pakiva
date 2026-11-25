from django.db.models.signals import post_save
from django.dispatch import receiver

from apps.catalog.models import Product


@receiver(post_save, sender=Product)
def queue_marketplace_push(sender, instance: Product, **kwargs) -> None:
    """After a product save, notify marketplaces that use push sync."""
    from django.db import transaction

    from apps.marketplace.services.push import schedule_pushes

    transaction.on_commit(lambda: schedule_pushes(instance.pk))
