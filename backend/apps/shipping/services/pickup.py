from dataclasses import dataclass

from apps.shipping.messages import PICKUP_CONFIRM_LABEL, PICKUP_NOTE
from apps.shipping.models import ShippingOrigin

# Store opening hours as (from, to) pairs, 24-hour "HH:MM".
OPENING_HOURS: tuple[tuple[str, str], ...] = (("09:00", "14:00"), ("16:00", "21:00"))


@dataclass(frozen=True)
class PickupInfo:
    address: str
    hours: tuple[tuple[str, str], ...]

    def as_dict(self) -> dict[str, object]:
        return {
            "address": self.address, "hours": [{"from": start, "to": end} for start, end in self.hours],
            "note": PICKUP_NOTE, "confirm_label": PICKUP_CONFIRM_LABEL,
        }


def pickup_info() -> PickupInfo | None:
    """Where and when an order can be collected, or None while the store address is not configured."""
    origin = ShippingOrigin.load()
    if not origin.address_line.strip():
        return None
    parts = [origin.province.name if origin.province else "", origin.city.name if origin.city else "", origin.address_line.strip()]
    return PickupInfo(address="، ".join(part for part in parts if part), hours=OPENING_HOURS)
