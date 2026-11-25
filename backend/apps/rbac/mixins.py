from rest_framework.permissions import BasePermission


class PermissionByActionMixin:
    """Pick permission classes per ViewSet action via `permission_map`."""

    permission_map: dict[str, list[type[BasePermission]]] = {}

    def get_permissions(self):
        classes = self.permission_map.get(self.action, self.permission_classes)
        return [cls() for cls in classes]
