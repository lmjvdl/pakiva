from collections.abc import Callable
from dataclasses import dataclass

import httpx
from django.conf import settings

from apps.accounts.models import Address
from apps.common.exceptions import DomainError
from apps.common.money import rial_to_toman, toman_to_rial
from apps.errorlog.models import ErrorReason
from apps.orders.models import Order
from apps.shipping.messages import CITY_UNSUPPORTED, SHIPPING_UNAVAILABLE
from apps.shipping.models import CarrierCity, ShippingOrigin, ShippingProvider
from apps.shipping.services.failure import Failure, PricedQuote, ShippingProviderError, classify
from apps.shipping.services.parcel import Parcel
from apps.shipping.services.postex_cities import CARRIER
from apps.utils.helper_functions.digits import normalize_digits

PAYER_SENDER = "SENDER"
PDF_MAGIC = b"%PDF"
SERVER_ERROR_FROM = 500


class PostexError(Exception):
    """The carrier rejected or failed a request."""

    def __init__(self, message: str, failure: Failure | None = None) -> None:
        super().__init__(message)
        self.failure = failure or Failure(ErrorReason.REJECTED, message)


def _headers() -> dict[str, str]:
    return {"x-api-key": settings.POSTEX_API_KEY}


def _url(path: str) -> str:
    return f"{settings.POSTEX_API_URL.rstrip('/')}{path}"


def _city_codes(provider: ShippingProvider, origin: ShippingOrigin, city_id: int) -> tuple[int, int]:
    """Postex ids of the origin and destination cities."""
    wanted = [city_id] if provider.origin_city_code else [origin.city_id, city_id]
    if not provider.origin_city_code and origin.city_id is None:
        raise DomainError(SHIPPING_UNAVAILABLE, 503)
    codes = dict(CarrierCity.objects.filter(carrier=CARRIER, city_id__in=wanted).values_list("city_id", "code"))
    from_code = provider.origin_city_code or codes.get(origin.city_id)
    if from_code is None:
        raise DomainError(SHIPPING_UNAVAILABLE, 503)
    if city_id not in codes:
        raise DomainError(CITY_UNSUPPORTED)
    return from_code, codes[city_id]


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
                "total_weight": max(parcel.weight_grams, 1), "total_value": toman_to_rial(items_total), "box_type_id": provider.box_type_id,
            },
        }],
    }


def postex_quote_request(provider: ShippingProvider, address: Address, items_total: int, parcel: Parcel) -> Callable[[], PricedQuote]:
    """Prepare a quote (database work now) and return the network call that prices it, safe to run in a worker thread."""
    from_code, to_code = _city_codes(provider, ShippingOrigin.load(), address.city_id)
    payload = _payload(provider, from_code, to_code, items_total, parcel)

    def send() -> PricedQuote:
        try:
            response = httpx.post(_url("/api/v1/shipping/quotes"), json=payload, headers=_headers(), timeout=settings.EXTERNAL_HTTP_TIMEOUT)
            response.raise_for_status()
            return PricedQuote(rial_to_toman(int(response.json()["shipping_price"])))
        except (httpx.HTTPError, KeyError, ValueError, TypeError) as error:
            failure = classify(error)
            if provider.fallback_cost:
                return PricedQuote(provider.fallback_cost, failure)
            raise ShippingProviderError(failure) from None

    return send


def _split_name(full_name: str) -> tuple[str, str]:
    first, _, last = full_name.strip().partition(" ")
    return first or "-", last or "-"


def _contact(full_name: str, mobile: str) -> dict:
    first, last = _split_name(full_name)
    number = normalize_digits(mobile)
    return {"first_name": first, "last_name": last, "mobile_no": number, "telephone_no": number}


def _registration_payload(order: Order, provider: ShippingProvider, origin: ShippingOrigin, from_code: int, to_code: int) -> dict:
    return {
        "collection_type": provider.collection_type,
        "custom_batch_no": order.number,
        "parcels": [{
            "from": {
                "contact": _contact(origin.sender_name, origin.sender_mobile),
                "location": {"city_id": from_code, "address": origin.address_line, "post_code": normalize_digits(origin.postal_code)},
            },
            "to": {
                "contact": _contact(order.receiver_name, order.receiver_mobile),
                "location": {"city_id": to_code, "address": order.address_line, "post_code": normalize_digits(order.postal_code)},
            },
            "parcel_items": [
                {"description": item.title, "sku": item.sku, "quantity": item.quantity, "price": toman_to_rial(item.unit_price)}
                for item in order.items.all()
            ],
            "parcel_properties": {
                "length": order.parcel_length_cm, "width": order.parcel_width_cm, "height": order.parcel_height_cm,
                "total_weight": max(order.parcel_weight_grams, 1), "total_value": toman_to_rial(order.items_total), "pre_paid_amount": 0,
                "total_value_currency": "IRR", "box_type_id": provider.box_type_id,
            },
            "courier": {"name": provider.courier_code, "service_type": provider.service_type, "payment_type": PAYER_SENDER},
            "custom_order_no": order.number,
            "ready_to_accept": True,
        }],
    }


@dataclass(frozen=True)
class RegisteredParcel:
    parcel_no: int
    tracking_number: str
    barcode: str
    tracking_url: str
    cost: int


def _http_failure(status: int, detail: str) -> Failure:
    reason = ErrorReason.HTTP_ERROR if status >= SERVER_ERROR_FROM else ErrorReason.REJECTED
    return Failure(reason, detail, status)


def _parse_registration(body: dict) -> RegisteredParcel:
    try:
        result = body["result"][0]
        if not result["isSuccess"]:
            raise PostexError(str(result.get("message") or result))
        data = result["data"]
        shipment = data["shipments"][0]
        tracking = shipment["tracking"]
        return RegisteredParcel(
            parcel_no=int(data["parcel_no"]), tracking_number=tracking.get("tracking_number") or "",
            barcode=tracking.get("barcode") or "", tracking_url=tracking.get("tracking_url") or "",
            cost=rial_to_toman(int(shipment["shipping_rate"]["total_amount"])),
        )
    except (KeyError, IndexError, TypeError, ValueError) as error:
        raise PostexError(f"Unexpected registration response: {body!r}", Failure(ErrorReason.BAD_RESPONSE, repr(body))) from error


def postex_register(order: Order, provider: ShippingProvider) -> RegisteredParcel:
    """Register the order's parcel; this charges the shop's Postex wallet."""
    origin = ShippingOrigin.load()
    from_code, to_code = _city_codes(provider, origin, order.destination_city_id)
    try:
        response = httpx.post(
            _url("/api/v1/parcels/bulk"), json=_registration_payload(order, provider, origin, from_code, to_code),
            headers=_headers(), timeout=settings.EXTERNAL_HTTP_TIMEOUT,
        )
        body = response.json()
    except (httpx.HTTPError, ValueError) as error:
        raise PostexError(str(error), classify(error)) from error
    if not response.is_success:
        raise PostexError(str(body), _http_failure(response.status_code, str(body)))
    return _parse_registration(body)


def postex_label(parcel_no: int) -> bytes:
    """PDF postal label of a registered parcel."""
    try:
        response = httpx.get(_url(f"/api/v1/parcels/{parcel_no}/label"), headers=_headers(), timeout=settings.EXTERNAL_HTTP_TIMEOUT)
        response.raise_for_status()
    except httpx.HTTPError as error:
        raise PostexError(str(error), classify(error)) from error
    if not response.content.startswith(PDF_MAGIC):
        raise PostexError("The carrier did not return a PDF label.", Failure(ErrorReason.BAD_RESPONSE, response.text[:500]))
    return response.content


@dataclass(frozen=True)
class ParcelStatus:
    name: str
    group: int | None


def postex_status(parcel_no: int) -> ParcelStatus:
    """Current status of a registered parcel."""
    try:
        response = httpx.get(_url(f"/api/v1/parcels/{parcel_no}/status"), headers=_headers(), timeout=settings.EXTERNAL_HTTP_TIMEOUT)
        response.raise_for_status()
        body = response.json()
        return ParcelStatus(name=str(body["status_name"]), group=int(body["parent"]["code"]))
    except (httpx.HTTPError, KeyError, ValueError, TypeError) as error:
        raise PostexError(str(error), classify(error)) from error
