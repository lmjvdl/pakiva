from apps.seo.models import SlugHistory


def remember_slug_change(kind: str, object_id: int, old_slug: str, new_slug: str) -> None:
    """The old URL now redirects to this object; a slug that is live again stops redirecting."""
    SlugHistory.objects.filter(kind=kind, old_slug=new_slug).delete()
    SlugHistory.objects.update_or_create(kind=kind, old_slug=old_slug, defaults={"object_id": object_id})


def remember_deletion(kind: str, object_id: int, slug: str) -> None:
    """Every URL this object ever had is now gone."""
    SlugHistory.objects.filter(kind=kind, object_id=object_id).update(object_id=None)
    SlugHistory.objects.update_or_create(kind=kind, old_slug=slug, defaults={"object_id": None})
