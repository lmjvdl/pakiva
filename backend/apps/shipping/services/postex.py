import httpx
from django.conf import settings

from apps.accounts.models import Address
from apps.common.exceptions import DomainError
from apps.shipping.messages import CITY_UNSUPPORTED, SHIPPING_UNAVAILABLE
from apps.shipping.models import CarrierCity, ShippingOrigin, ShippingProvider
from apps.shipping.services.parcel import Parcel
from apps.shipping.services.postex_cities import CARRIER

PAYER_SENDER = "SENDER"


def _city_codes(provider: ShippingProvider, origin: ShippingOrigin, address: Address) -> tuple[int, int]:
    """Postex ids of the origin and destination cities."""
    wanted = [address.city_id] if provider.origin_city_code else [origin.city_id, address.city_id]
    if not provider.origin_city_code and origin.city_id is None:
        raise DomainError(SHIPPING_UNAVAILABLE, 503)
    codes = dict(CarrierCity.objects.filter(carrier=CARRIER, city_id__in=wanted).values_list("city_id", "code"))
    from_code = provider.origin_city_code or codes.get(origin.city_id)
    if from_code is None:
        raise DomainError(SHIPPING_UNAVAILABLE, 503)
    if address.city_id not in codes:
        raise DomainError(CITY_UNSUPPORTED)
    return from_code, codes[address.city_id]


def _payload(provider: ShippingProvider, from_code: int, to_code: int, items_total: int, parcel: Parcel) -> dict:
    return {
        "collection_type": provider.collection_type,
        "from_city_code": from_code,
        "courier": {"courier_code": provider.courier_code, "service_type": provider.service_type},
        "value_added_service": {"request_label": False, "request_packaging": False, "request_sms_notification": False},
        "parcels": [{
            "to_city_code": to_code,
            "payment_type": PAYER_SENDER,
            "parcel_properties": {
                "length": parcel.length_cm, "width": parcel.width_cm, "height": parcel.height_cm,
                "total_weight": max(parcel.weight_grams, 1), "total_value": items_total, "box_type_id": provider.box_type_id,
            },
        }],
    }


def postex_quote(provider: ShippingProvider, address: Address, items_total: int, parcel: Parcel) -> int:
    """Customer shipping price (Rial, VAT included) from the Postex quote API; pickup cost is the shop's."""
    from_code, to_code = _city_codes(provider, ShippingOrigin.load(), address)
    try:
        response = httpx.post(
            f"{settings.POSTEX_API_URL.rstrip('/')}/api/v1/shipping/quotes",
            json=_payload(provider, from_code, to_code, items_total, parcel),
            headers={"x-api-key": settings.POSTEX_API_KEY}, timeout=settings.EXTERNAL_HTTP_TIMEOUT,
        )
        response.raise_for_status()
        return int(response.json()["shipping_price"])
    except (httpx.HTTPError, KeyError, ValueError, TypeError):
        if provider.fallback_cost:
            return provider.fallback_cost
        raise DomainError(SHIPPING_UNAVAILABLE, 503) from None
