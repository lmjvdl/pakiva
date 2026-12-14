from django.db.models import Model
from django.db.models.signals import post_delete, pre_save
from django.dispatch import receiver

from apps.seo.services.history import remember_deletion, remember_slug_change
from apps.seo.services.registry import tracked_for


@receiver(pre_save)
def track_slug_change(sender: type[Model], instance: Model, raw: bool = False, **kwargs) -> None:
    tracked = tracked_for(sender)
    if tracked is None or raw or instance.pk is None:
        return
    old_slug = sender.objects.filter(pk=instance.pk).values_list("slug", flat=True).first()
    if old_slug and old_slug != instance.slug:
        remember_slug_change(tracked.kind, instance.pk, old_slug, instance.slug)


@receiver(post_delete)
def track_deletion(sender: type[Model], instance: Model, **kwargs) -> None:
    tracked = tracked_for(sender)
    if tracked is not None:
        remember_deletion(tracked.kind, instance.pk, instance.slug)
