from django.apps import AppConfig


class SeoConfig(AppConfig):
    """URL history of public pages: old slugs redirect (301) to the current one, deleted pages answer 410."""

    name = "apps.seo"

    def ready(self) -> None:
        from apps.seo.signals import slugs  # noqa: F401  (connects the receivers)
