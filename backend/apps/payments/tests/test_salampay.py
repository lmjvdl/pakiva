from datetime import timedelta
from unittest.mock import MagicMock, patch

import pytest
from django.utils import timezone

from apps.accounts.models import User
from apps.errorlog.models import ErrorEvent
from apps.orders.models import Order, OrderStatus
from apps.payments.models import GatewayKind, Payment, PaymentGateway, PaymentRefund, PaymentStatus, RefundStatus
from apps.payments.selectors.gateway import active_gateway, selectable_gateways
from apps.payments.services.payment import handle_callback, sync_pending_payments
from apps.payments.services.refund import refund_order_payment, sync_refund
from apps.payments.services.salampay import SalampayGateway
from apps.payments.services.types import GatewayError, GatewayRejected, RefundOutcome

HTTP = "apps.payments.services.salampay.httpx.request"
REFERENCE = 1_500_000_000
PAID = {"id": 88, "reference_id": REFERENCE, "amount": 10_000, "status": {"value": 3, "name": "PAID"}}
EXPLAINED = {"errors": [{"message": "v1.payment.not_found"}]}


def _response(status: int, body: dict) -> MagicMock:
    response = MagicMock(status_code=status, text=str(body))
    response.json.return_value = body
    return response


@pytest.fixture
def gateway() -> SalampayGateway:
    return SalampayGateway(PaymentGateway(kind=GatewayKind.SALAMPAY, title="s", merchant_id="SECRET"))


@pytest.fixture
def payment() -> MagicMock:
    payment = MagicMock(pk=42, amount=1000, authority=str(REFERENCE))
    payment.order.number, payment.order.receiver_mobile, payment.order.discount_amount = "PK1", "09120000000", 50
    payment.order.items.all.return_value = [MagicMock(product_id=7, title="گوشی", unit_price=450, quantity=2)]
    return payment


@pytest.fixture
def stored(db) -> Payment:
    user = User.objects.create(mobile="09120000000", username="u")
    order = Order.objects.create(number="PK9", user=user, receiver_mobile="09120000000", items_total=1000, total=1000)
    row = PaymentGateway.objects.create(kind=GatewayKind.SALAMPAY, title="s", merchant_id="SECRET")
    return Payment.objects.create(order=order, gateway=row, amount=1000, authority=str(REFERENCE))


def _echo_session(method: str, url: str, **kwargs) -> MagicMock:
    sent = kwargs["json"]
    return _response(201, {"session": {"id": 5, "key": "a/b", "amount": sent["amount"], "reference_id": sent["reference_id"]}})


def test_start_sends_rial_lines_that_add_up_to_the_amount(gateway, payment) -> None:
    with patch(HTTP, side_effect=_echo_session) as call:
        result = gateway.start(payment, "http://cb")
    sent = call.call_args.kwargs["json"]
    assert call.call_args.args == ("POST", "https://salam-pay-api.basalam.com/public-api/v1/sessions")
    assert call.call_args.kwargs["headers"]["X-Client-Secret"] == "SECRET"
    assert sent["amount"] == 10_000 and sent["callback_url"] == "http://cb"
    assert sum(line["unit_price"] * line["quantity"] for line in sent["items"]) - sent["discount"] == 10_000
    assert result.authority == str(sent["reference_id"]) and result.redirect_url.endswith("/payment-interface/a%2Fb")


@pytest.mark.parametrize("response", [
    _response(409, EXPLAINED), _response(200, {}), _response(200, {"session": {"key": "k", "amount": 1, "reference_id": 1}}),
])
def test_start_rejects_failed_or_mismatched_sessions(gateway, payment, response) -> None:
    with patch(HTTP, return_value=response), pytest.raises(GatewayError):
        gateway.start(payment, "http://cb")


def test_verify_uses_the_inquiry_and_ignores_the_callback_claim(gateway, payment) -> None:
    with patch(HTTP, return_value=_response(200, PAID)):
        result = gateway.verify(payment, {"status": "failed"})
    assert (result.ok, result.ref_id) == (True, "88")


@pytest.mark.parametrize(("response", "pending"), [
    (_response(404, EXPLAINED), True),
    (_response(200, {**PAID, "status": {"value": 1, "name": "PENDING"}}), True),
    (_response(200, {**PAID, "status": {"value": 4, "name": "FAILED"}}), False),
])
def test_verify_tells_open_payments_from_failed_ones(gateway, payment, response, pending) -> None:
    with patch(HTTP, return_value=response):
        result = gateway.verify(payment, {})
    assert (result.ok, result.pending) == (False, pending)


@pytest.mark.parametrize("response", [
    _response(200, {**PAID, "amount": 9_000}), _response(200, {**PAID, "reference_id": 1}), _response(502, {}), _response(404, {}),
])
def test_verify_never_settles_an_unclear_answer(gateway, payment, response) -> None:
    with patch(HTTP, return_value=response), pytest.raises(GatewayError):
        gateway.verify(payment, {})


def test_refund_refusal_differs_from_an_unknown_outcome(gateway, payment) -> None:
    with patch(HTTP, return_value=_response(202, {"status": "accepted"})) as call:
        assert gateway.refund(payment, "1600000000", 500) == "1600000000"
    assert call.call_args.kwargs["json"]["amount"] == 5_000 and call.call_args.kwargs["json"]["pay_reference_id"] == REFERENCE
    with patch(HTTP, return_value=_response(422, EXPLAINED)), pytest.raises(GatewayRejected):
        gateway.refund(payment, "1600000000", 500)
    with patch(HTTP, return_value=_response(502, {})), pytest.raises(GatewayError) as error:
        gateway.refund(payment, "1600000000", 500)
    assert not isinstance(error.value, GatewayRejected)


def test_refund_status_needs_a_matching_final_answer(gateway, payment) -> None:
    body = {"final_status": {"value": 3}, "adjustment": {"reference_id": 1_600_000_000, "pay": {"reference_id": REFERENCE}}}
    with patch(HTTP, return_value=_response(200, body)):
        assert gateway.refund_status(payment, "1600000000") == RefundOutcome.SUCCESS
        with pytest.raises(GatewayError):
            gateway.refund_status(payment, "1600000001")
    with patch(HTTP, return_value=_response(404, EXPLAINED)):
        assert gateway.refund_status(payment, "1600000000") == RefundOutcome.NOT_FOUND


@pytest.mark.django_db
def test_gateway_is_hidden_until_its_key_is_entered(settings) -> None:
    settings.PAYMENTS_ALLOW_FAKE = False
    row, _ = PaymentGateway.objects.update_or_create(kind=GatewayKind.SALAMPAY, defaults={"title": "s", "merchant_id": "", "is_active": True})
    assert row not in selectable_gateways() and active_gateway(gateway_id=row.pk) != row
    row.merchant_id = "SECRET"
    row.save()
    assert row in selectable_gateways() and active_gateway(gateway_id=row.pk) == row


def test_open_payment_keeps_the_order_waiting_without_an_error(stored) -> None:
    with patch(HTTP, return_value=_response(404, EXPLAINED)):
        order = handle_callback(stored.pk, {})
    stored.refresh_from_db()
    assert (stored.status, order.status) == (PaymentStatus.PENDING, OrderStatus.PENDING_PAYMENT)
    assert not ErrorEvent.objects.exists()


def test_sync_settles_a_payment_whose_customer_never_came_back(stored) -> None:
    with patch(HTTP, return_value=_response(200, PAID)):
        assert sync_pending_payments() == 1
    stored.refresh_from_db()
    stored.order.refresh_from_db()
    assert stored.status == PaymentStatus.PAID and stored.order.paid_at is not None


def test_sync_skips_old_payments(stored) -> None:
    Payment.objects.update(created_at=timezone.now() - timedelta(days=2))
    with patch(HTTP) as call:
        assert sync_pending_payments() == 0
    call.assert_not_called()


def test_payment_for_a_cancelled_order_is_kept_and_reported(stored) -> None:
    Order.objects.update(status=OrderStatus.CANCELLED)
    with patch(HTTP, return_value=_response(200, PAID)):
        order = handle_callback(stored.pk, {})
    stored.refresh_from_db()
    assert stored.status == PaymentStatus.PAID and order.status == OrderStatus.CANCELLED
    assert ErrorEvent.objects.filter(order_number="PK9").count() == 1


def test_order_refund_goes_back_through_salampay(stored) -> None:
    Payment.objects.update(status=PaymentStatus.PAID, ref_id="88")
    with patch(HTTP, return_value=_response(202, {"status": "accepted"})):
        refund = refund_order_payment(stored.order, 400)
    assert refund is not None and refund.tracking_code == refund.provider_id
    body = {"final_status": {"value": 3}, "adjustment": {"reference_id": int(refund.provider_id), "pay": {"reference_id": REFERENCE}}}
    with patch(HTTP, return_value=_response(200, body)):
        sync_refund(refund)
    assert PaymentRefund.objects.get().status == RefundStatus.SUCCESS
