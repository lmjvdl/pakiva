from rest_framework import serializers

from apps.catalog.codenames import PRODUCT_COST_VIEW
from apps.rbac.services.access import user_has_permission


def can_see_cost(serializer: serializers.BaseSerializer) -> bool:
    """Purchase prices are shown only to a request whose user holds the cost permission."""
    request = serializer.context.get("request")
    return bool(request) and user_has_permission(request.user, PRODUCT_COST_VIEW)


class CostFieldsMixin:
    """Removes `cost_fields` (purchase price, profit) from input and output for staff who may not see them."""

    cost_fields: tuple[str, ...] = ()

    def get_fields(self) -> dict[str, serializers.Field]:
        fields = super().get_fields()
        if not can_see_cost(self):
            for name in self.cost_fields:
                fields.pop(name, None)
        return fields
