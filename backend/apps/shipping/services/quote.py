import math
from dataclasses import dataclass

import httpx
from django.conf import settings

from apps.accounts.models import Address
from apps.common.exceptions import DomainError
from apps.geo.models import City, Province
from apps.shipping.messages import SHIPPING_UNAVAILABLE
from apps.shipping.models import ShippingOrigin, ShippingProvider, ShippingProviderKind
from apps.shipping.services.parcel import Parcel
from apps.shipping.services.postex import postex_quote


@dataclass(frozen=True)
class ShippingQuote:
    provider: str
    amount: int
    provider_id: int


def _active_provider() -> ShippingProvider:
    queryset = ShippingProvider.objects.filter(is_active=True)
    provider = queryset.filter(is_default=True).first() or queryset.first()
    if provider is None:
        raise DomainError(SHIPPING_UNAVAILABLE, 503)
    return provider


def _fixed(provider: ShippingProvider, items_total: int, parcel: Parcel) -> int:
    if provider.free_over and items_total >= provider.free_over:
        return 0
    return provider.base_cost + math.ceil(parcel.weight_grams / 1000) * provider.per_kg_cost


def _location(province: Province | None, city: City | None, postal_code: str) -> dict:
    """Place description with names plus the official division codes carriers map their own ids from."""
    return {
        "province": province.name if province else "", "province_code": province.code if province else None,
        "city": city.name if city else "", "city_code": city.code if city else None,
        "postal_code": postal_code,
    }


def _external(provider: ShippingProvider, address: Address, items_total: int, parcel: Parcel) -> int:
    origin = ShippingOrigin.load()
    payload = {
        "origin": _location(origin.province, origin.city, origin.postal_code),
        "destination": _location(address.province, address.city, address.postal_code),
        "weight_grams": parcel.weight_grams,
        "declared_value": items_total,
    }
    headers = {"Authorization": f"Bearer {provider.token}"} if provider.token else {}
    auth = (provider.username, provider.password) if provider.username else None
    try:
        response = httpx.post(provider.endpoint, json=payload, headers=headers, auth=auth, timeout=settings.EXTERNAL_HTTP_TIMEOUT)
        response.raise_for_status()
        return int(response.json()["price"])
    except (httpx.HTTPError, KeyError, ValueError, TypeError):
        if provider.fallback_cost:
            return provider.fallback_cost
        raise DomainError(SHIPPING_UNAVAILABLE, 503) from None


def quote_shipping(address: Address, items_total: int, parcel: Parcel) -> ShippingQuote:
    """Return the shipping cost (Rial) for an address using the active provider."""
    provider = _active_provider()
    if provider.kind == ShippingProviderKind.HTTP_JSON:
        amount = _external(provider, address, items_total, parcel)
    elif provider.kind == ShippingProviderKind.POSTEX:
        amount = postex_quote(provider, address, items_total, parcel)
    else:
        amount = _fixed(provider, items_total, parcel)
    return ShippingQuote(provider=provider.title, amount=amount, provider_id=provider.pk)
