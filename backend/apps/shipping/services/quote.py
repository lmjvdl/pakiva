import math
from collections.abc import Callable
from concurrent.futures import ThreadPoolExecutor
from dataclasses import dataclass

import httpx
from django.conf import settings

from apps.accounts.models import Address
from apps.common.exceptions import DomainError
from apps.geo.models import City, Province
from apps.shipping.messages import SHIPPING_UNAVAILABLE
from apps.shipping.models import ShippingOrigin, ShippingProvider, ShippingProviderKind
from apps.shipping.services.parcel import Parcel
from apps.shipping.services.postex import postex_quote_request


@dataclass(frozen=True)
class ShippingQuote:
    provider: str
    amount: int
    provider_id: int


def _active_providers() -> list[ShippingProvider]:
    """Active providers, the default one first."""
    return list(ShippingProvider.objects.filter(is_active=True).order_by("-is_default", "title", "pk"))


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


def _external(provider: ShippingProvider, address: Address, items_total: int, parcel: Parcel) -> Callable[[], int]:
    origin = ShippingOrigin.load()
    payload = {
        "origin": _location(origin.province, origin.city, origin.postal_code),
        "destination": _location(address.province, address.city, address.postal_code),
        "weight_grams": parcel.weight_grams,
        "declared_value": items_total,
    }
    headers = {"Authorization": f"Bearer {provider.token}"} if provider.token else {}
    auth = (provider.username, provider.password) if provider.username else None

    def send() -> int:
        try:
            response = httpx.post(provider.endpoint, json=payload, headers=headers, auth=auth, timeout=settings.EXTERNAL_HTTP_TIMEOUT)
            response.raise_for_status()
            return int(response.json()["price"])
        except (httpx.HTTPError, KeyError, ValueError, TypeError):
            if provider.fallback_cost:
                return provider.fallback_cost
            raise DomainError(SHIPPING_UNAVAILABLE, 503) from None

    return send


def _prepare(provider: ShippingProvider, address: Address, items_total: int, parcel: Parcel) -> Callable[[], int]:
    """Do the database work for one provider now; the returned call only touches the network."""
    if provider.kind == ShippingProviderKind.HTTP_JSON:
        return _external(provider, address, items_total, parcel)
    if provider.kind == ShippingProviderKind.POSTEX:
        return postex_quote_request(provider, address, items_total, parcel)
    amount = _fixed(provider, items_total, parcel)
    return lambda: amount


def _quote(provider: ShippingProvider, address: Address, items_total: int, parcel: Parcel) -> ShippingQuote:
    amount = _prepare(provider, address, items_total, parcel)()
    return ShippingQuote(provider=provider.title, amount=amount, provider_id=provider.pk)


def quote_shipping(address: Address, items_total: int, parcel: Parcel, provider_id: int | None = None) -> ShippingQuote:
    """Shipping cost (Rial) from the chosen provider, or from the default one when none is chosen."""
    providers = _active_providers()
    if provider_id is not None:
        providers = [provider for provider in providers if provider.pk == provider_id]
    if not providers:
        raise DomainError(SHIPPING_UNAVAILABLE, 503)
    return _quote(providers[0], address, items_total, parcel)


def quote_options(address: Address, items_total: int, parcel: Parcel) -> list[ShippingQuote]:
    """Quotes of every active provider the customer can choose from, priced concurrently; failing providers are left out."""
    prepared: list[tuple[ShippingProvider, Callable[[], int]]] = []
    last_error: DomainError | None = None
    for provider in _active_providers():
        try:
            prepared.append((provider, _prepare(provider, address, items_total, parcel)))
        except DomainError as error:
            last_error = error
    options: list[ShippingQuote] = []
    if prepared:
        with ThreadPoolExecutor(max_workers=len(prepared)) as pool:
            futures = [(provider, pool.submit(send)) for provider, send in prepared]
        for provider, future in futures:
            try:
                options.append(ShippingQuote(provider=provider.title, amount=future.result(), provider_id=provider.pk))
            except DomainError as error:
                last_error = error
    if not options:
        raise last_error or DomainError(SHIPPING_UNAVAILABLE, 503)
    return options
