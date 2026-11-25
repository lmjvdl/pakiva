from django.apps import AppConfig


class MarketplaceConfig(AppConfig):
    """Price-comparison / marketplace feeds (Torob, Snapp, Google-style) and push sync."""

    name = "apps.marketplace"

    def ready(self) -> None:
        from apps.marketplace import signals  # noqa: F401
