from importlib import import_module

from django.apps import apps as django_apps

from apps.permissions.models import Permission


def collect_declared_permissions() -> dict[str, tuple[str, str]]:
    """Gather PERMISSIONS = {codename: description} from every app's codenames module."""
    declared: dict[str, tuple[str, str]] = {}
    for config in django_apps.get_app_configs():
        if not config.name.startswith("apps."):
            continue
        try:
            module = import_module(f"{config.name}.codenames")
        except ModuleNotFoundError:
            continue
        for codename, description in getattr(module, "PERMISSIONS", {}).items():
            declared[codename] = (config.label, description)
    return declared


def sync_permissions() -> int:
    """Create or update Permission rows from app declarations. Returns the declared count."""
    declared = collect_declared_permissions()
    for codename, (app_label, description) in declared.items():
        Permission.objects.update_or_create(
            codename=codename, defaults={"app_label": app_label, "description": description}
        )
    Permission.objects.exclude(codename__in=declared.keys()).delete()
    return len(declared)
