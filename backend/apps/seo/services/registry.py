from dataclasses import dataclass

from django.apps import apps
from django.db.models import Model, Q, QuerySet

from apps.seo.models import SlugKind


@dataclass(frozen=True)
class TrackedModel:
    kind: str
    model_label: str
    path_prefix: str
    visible: Q

    def model(self) -> type[Model]:
        return apps.get_model(self.model_label)

    def visible_objects(self) -> QuerySet:
        return self.model().objects.filter(self.visible)

    def path(self, slug: str) -> str:
        return f"{self.path_prefix}{slug}"


TRACKED = (
    TrackedModel(SlugKind.PRODUCT, "catalog.Product", "/product/", Q(is_active=True)),
    TrackedModel(SlugKind.CATEGORY, "catalog.Category", "/category/", Q(is_active=True)),
    TrackedModel(SlugKind.BRAND, "brands.Brand", "/brand/", Q(is_active=True)),
    TrackedModel(SlugKind.ARTICLE, "articles.Article", "/articles/", Q(status="published")),
)


def tracked_for(model: type[Model]) -> TrackedModel | None:
    label = model._meta.label
    return next((item for item in TRACKED if item.model_label == label), None)
