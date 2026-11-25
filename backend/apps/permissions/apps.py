from django.apps import AppConfig
from django.db.models.signals import post_migrate


def _sync(sender, **kwargs) -> None:
    from apps.permissions.services.sync import sync_permissions

    sync_permissions()


class PermissionsConfig(AppConfig):
    """Per-app permission declarations, synced to the database after migrate."""

    name = "apps.permissions"

    def ready(self) -> None:
        post_migrate.connect(_sync, sender=self)
