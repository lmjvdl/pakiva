from django.apps import AppConfig
from django.db.models.signals import post_migrate


def _ensure_roles(sender, **kwargs) -> None:
    from apps.permissions.services.sync import sync_permissions
    from apps.rbac.services.default_roles import ensure_default_roles

    sync_permissions()  # the permissions app's own sync may run after this receiver
    ensure_default_roles()


class RbacConfig(AppConfig):
    """Roles made of permission codenames; the standard ones are created after migrate."""

    name = "apps.rbac"

    def ready(self) -> None:
        post_migrate.connect(_ensure_roles, sender=self)
