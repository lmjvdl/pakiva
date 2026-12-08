from unittest.mock import MagicMock, patch

import httpx
import pytest

from apps.errorlog.models import ErrorEvent, ErrorOperation, ErrorReason
from apps.shipping.services.failure import classify
from apps.shipping.services.parcel import Parcel
from apps.shipping.services.quote import quote_options, quote_shipping
from apps.shipping.services.shipment import register_order_parcel, sync_shipments
from apps.shipping.tests.test_postex_parcels import GET, POST, _registration, paid_order, shipment  # noqa: F401
from apps.shipping.tests.test_postex_quote import setup  # noqa: F401

PARCEL = Parcel(2000, 30, 20, 20)


def _http_error(status: int, text: str = "bad") -> httpx.HTTPStatusError:
    response = httpx.Response(status, text=text, request=httpx.Request("POST", "https://x"))
    return httpx.HTTPStatusError("boom", request=response.request, response=response)


@pytest.mark.parametrize(("error", "reason", "status"), [
    (httpx.ReadTimeout("slow"), ErrorReason.TIMEOUT, None),
    (httpx.ConnectError("down"), ErrorReason.CONNECTION, None),
    (_http_error(503, "maintenance"), ErrorReason.HTTP_ERROR, 503),
    (_http_error(401, "bad key"), ErrorReason.REJECTED, 401),
    (KeyError("shipping_price"), ErrorReason.BAD_RESPONSE, None),
])
def test_classify(error, reason, status) -> None:
    failure = classify(error)
    assert failure.reason == reason and failure.http_status == status and failure.detail


@pytest.mark.django_db
def test_failed_quote_is_logged_with_customer_and_context(setup) -> None:  # noqa: F811
    provider, address, destination = setup
    with patch(POST, side_effect=httpx.ReadTimeout("slow")), pytest.raises(Exception):  # noqa: B017, PT011
        quote_shipping(address, 5_000_000, PARCEL, user=address.user)
    event = ErrorEvent.objects.get()
    assert (event.operation, event.reason, event.method_title) == (ErrorOperation.QUOTE, ErrorReason.TIMEOUT, provider.title)
    assert event.user == address.user and event.user_mobile == address.user.mobile and not event.fallback_used
    assert event.context["destination_city"] == destination.name and event.context["weight_grams"] == 2000


@pytest.mark.django_db
def test_quote_with_fallback_price_still_logs_the_failure(setup) -> None:  # noqa: F811
    provider, address, _ = setup
    provider.fallback_cost = 777_000
    provider.save()
    with patch(POST, side_effect=httpx.ConnectError("down")):
        quote = quote_shipping(address, 5_000_000, PARCEL, user=address.user)
    assert quote.amount == 777_000
    event = ErrorEvent.objects.get()
    assert event.fallback_used and event.reason == ErrorReason.CONNECTION


@pytest.mark.django_db
def test_options_log_each_failing_provider_and_return_the_rest(setup) -> None:  # noqa: F811
    provider, address, _ = setup
    with patch(POST, side_effect=httpx.ReadTimeout("slow")):
        assert quote_options(address, 5_000_000, PARCEL, address.user) == []
    assert ErrorEvent.objects.count() == 1


@pytest.mark.django_db
def test_successful_quote_logs_nothing(setup) -> None:  # noqa: F811
    _, address, _ = setup
    ok = MagicMock()
    ok.json.return_value = {"shipping_price": 1_000_000}
    with patch(POST, return_value=ok):
        assert [o.amount for o in quote_options(address, 5_000_000, PARCEL)] == [1_000_000]
    assert not ErrorEvent.objects.exists()


@pytest.mark.django_db
def test_registration_failure_is_logged_for_the_order(paid_order) -> None:  # noqa: F811
    with patch(POST, return_value=_registration(ok=False)), pytest.raises(Exception):  # noqa: B017, PT011
        register_order_parcel(paid_order.pk)
    event = ErrorEvent.objects.get()
    assert event.operation == ErrorOperation.REGISTER and event.order_number == paid_order.number
    assert event.user == paid_order.user and "no wallet" in event.detail and event.method_title == paid_order.shipping_provider


@pytest.mark.django_db
def test_status_sync_failure_is_logged_with_parcel(shipment) -> None:  # noqa: F811
    with patch(GET, side_effect=httpx.ReadTimeout("slow")):
        assert sync_shipments() == 0
    event = ErrorEvent.objects.get()
    assert event.operation == ErrorOperation.STATUS and event.reason == ErrorReason.TIMEOUT
    assert event.context == {"parcel_no": 11} and event.order_number == shipment.order.number
