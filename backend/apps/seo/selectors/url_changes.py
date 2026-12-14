from collections import defaultdict

from apps.seo.models import SlugHistory
from apps.seo.services.registry import TRACKED


def url_changes() -> dict[str, object]:
    """Old public paths: `redirects` maps an old path to the current one, `gone` lists paths of deleted pages.

    Old slugs of pages that still exist but are hidden (inactive, draft) are left out, so they keep answering 404.
    """
    rows = defaultdict(list)
    gone: list[str] = []
    for row in SlugHistory.objects.all():
        rows[row.kind].append(row)
    redirects: dict[str, str] = {}
    for tracked in TRACKED:
        history = rows.get(tracked.kind, [])
        ids = {row.object_id for row in history if row.object_id is not None}
        existing = set(tracked.model().objects.filter(pk__in=ids).values_list("pk", flat=True))
        current = dict(tracked.visible_objects().filter(pk__in=ids).values_list("pk", "slug"))
        for row in history:
            if row.object_id is None or row.object_id not in existing:
                gone.append(tracked.path(row.old_slug))
            elif row.object_id in current and current[row.object_id] != row.old_slug:
                redirects[tracked.path(row.old_slug)] = tracked.path(current[row.object_id])
    return {"redirects": redirects, "gone": sorted(gone)}
