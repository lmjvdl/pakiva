import math
from collections.abc import Callable
from concurrent.futures import ThreadPoolExecutor
from dataclasses import dataclass, replace

import httpx
from django.conf import settings

from apps.accounts.models import Address, User
from apps.common.exceptions import DomainError
from apps.geo.models import City, Province
from apps.shipping.messages import SHIPPING_UNAVAILABLE
from apps.shipping.models import ShippingOrigin, ShippingProvider, ShippingProviderKind
from apps.shipping.services.error_log import log_quote_failure
from apps.shipping.services.failure import PricedQuote, ShippingProviderError, classify
from apps.shipping.services.parcel import Parcel
from apps.shipping.services.pickup import pickup_info
from apps.shipping.services.postex import postex_quote_request


@dataclass(frozen=True)
class ShippingQuote:
    provider: str
    amount: int
    provider_id: int
    pay_on_delivery: bool = False
    is_pickup: bool = False
    needs_coordination: bool = False
    note: str = ""


def _active_providers() -> list[ShippingProvider]:
    """Active providers, the default one first."""
    return list(ShippingProvider.objects.filter(is_active=True).order_by("-is_default", "title", "pk"))


def _offered(provider: ShippingProvider) -> bool:
    """Pickup is offered only once the store address is known; freight only through products that need it."""
    if provider.kind == ShippingProviderKind.FREIGHT:
        return False
    return provider.kind != ShippingProviderKind.PICKUP or pickup_info() is not None


def _regular_providers(tipax_only: bool = False) -> list[ShippingProvider]:
    return [provider for provider in _active_providers() if _offered(provider) and (provider.is_tipax or not tipax_only)]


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


def _external(provider: ShippingProvider, address: Address, items_total: int, parcel: Parcel) -> Callable[[], PricedQuote]:
    origin = ShippingOrigin.load()
    payload = {
        "origin": _location(origin.province, origin.city, origin.postal_code),
        "destination": _location(address.province, address.city, address.postal_code),
        "weight_grams": parcel.weight_grams,
        "declared_value": items_total,
    }
    headers = {"Authorization": f"Bearer {provider.token}"} if provider.token else {}
    auth = (provider.username, provider.password) if provider.username else None

    def send() -> PricedQuote:
        try:
            response = httpx.post(provider.endpoint, json=payload, headers=headers, auth=auth, timeout=settings.EXTERNAL_HTTP_TIMEOUT)
            response.raise_for_status()
            return PricedQuote(int(response.json()["price"]))
        except (httpx.HTTPError, KeyError, ValueError, TypeError) as error:
            failure = classify(error)
            if provider.fallback_cost:
                return PricedQuote(provider.fallback_cost, failure)
            raise ShippingProviderError(failure) from None

    return send


def _prepare(provider: ShippingProvider, address: Address, items_total: int, parcel: Parcel) -> Callable[[], PricedQuote]:
    """Do the database work for one provider now; the returned call only touches the network."""
    if provider.kind == ShippingProviderKind.HTTP_JSON:
        return _external(provider, address, items_total, parcel)
    if provider.kind == ShippingProviderKind.POSTEX:
        return postex_quote_request(provider, address, items_total, parcel)
    priced = PricedQuote(0 if provider.kind == ShippingProviderKind.PICKUP else _fixed(provider, items_total, parcel))
    return lambda: priced


@dataclass(frozen=True)
class _Request:
    """What a quote was asked for, kept so a failure can be logged with its context."""

    address: Address
    items_total: int
    parcel: Parcel
    user: User | None


def _log_failure(provider: ShippingProvider, failure: Failure, request: _Request, fallback_used: bool) -> None:
    if provider.kind == ShippingProviderKind.POSTEX:
        city_name = request.address.city.name if request.address.city_id else ""
        log_quote_failure(
            provider, failure, user=request.user, city_name=city_name, items_total=request.items_total, parcel=request.parcel,
            fallback_used=fallback_used,
        )


def _settle(provider: ShippingProvider, send: Callable[[], PricedQuote], request: _Request) -> ShippingQuote:
    """Run one prepared quote, logging whatever went wrong. Raises ShippingProviderError without a fallback price."""
    try:
        priced = send()
    except ShippingProviderError as error:
        _log_failure(provider, error.failure, request, fallback_used=False)
        raise
    if priced.failure:
        _log_failure(provider, priced.failure, request, fallback_used=True)
    return ShippingQuote(
        provider=provider.title, amount=priced.amount, provider_id=provider.pk, pay_on_delivery=provider.pay_on_delivery,
        is_pickup=provider.kind == ShippingProviderKind.PICKUP, note=provider.description,
    )


def quote_shipping(address: Address, items_total: int, parcel: Parcel, provider_id: int | None = None, user: User | None = None, tipax_only: bool = False) -> ShippingQuote:
    """Shipping cost (Toman) from the chosen provider, or from the default regular one when none is chosen."""
    providers = [p for p in _regular_providers(tipax_only) if provider_id is None or p.pk == provider_id]
    if not providers:
        raise DomainError(SHIPPING_UNAVAILABLE, 503)
    provider = providers[0]
    request = _Request(address, items_total, parcel, user)
    quote = _settle(provider, _prepare(provider, address, items_total, parcel), request)
    return replace(quote, amount=0) if provider.pay_on_delivery else quote


def quote_options(address: Address, items_total: int, parcel: Parcel, user: User | None = None, tipax_only: bool = False) -> list[ShippingQuote]:
    """Quotes of every regular (or only every Tipax) provider, priced concurrently. Providers that fail are left out, so the list may be empty."""
    request = _Request(address, items_total, parcel, user)
    prepared: list[tuple[ShippingProvider, Callable[[], PricedQuote]]] = []
    for provider in _regular_providers(tipax_only):
        try:
            prepared.append((provider, _prepare(provider, address, items_total, parcel)))
        except DomainError:
            continue
    options: list[ShippingQuote] = []
    if prepared:
        with ThreadPoolExecutor(max_workers=len(prepared)) as pool:
            futures = [(provider, pool.submit(send)) for provider, send in prepared]
        for provider, future in futures:
            try:
                options.append(_settle(provider, future.result, request))
            except ShippingProviderError:
                continue
    return options


def coordinated_quotes(providers: list[ShippingProvider]) -> list[ShippingQuote]:
    """Freight methods of products that need a phone-arranged shipment: no online price, the customer is told why."""
    return [
        ShippingQuote(provider=p.title, amount=0, provider_id=p.pk, needs_coordination=True, note=p.description)
        for p in providers
    ]
