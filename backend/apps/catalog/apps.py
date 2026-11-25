from django.apps import AppConfig


class CatalogConfig(AppConfig):
    """Categories, products, attributes and discounts."""

    name = "apps.catalog"

    def ready(self) -> None:
        from apps.catalog import signals  # noqa: F401
