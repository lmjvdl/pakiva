import pytest
from unittest.mock import MagicMock, patch

from django.core.cache import cache

from apps.payments.models import GatewayKind, PaymentGateway
from apps.payments.services.digipay import TOKEN_CACHE_KEY, DigipayGateway
from apps.payments.services.types import GatewayError

HTTP = "apps.payments.services.digipay.httpx"


def _response(status: int, body: dict) -> MagicMock:
    response = MagicMock(status_code=status, text=str(body))
    response.json.return_value = body
    return response


@pytest.fixture
def gateway(settings) -> DigipayGateway:
    settings.DIGIPAY_CLIENT_ID, settings.DIGIPAY_CLIENT_SECRET = "cid", "secret"
    settings.DIGIPAY_USERNAME, settings.DIGIPAY_PASSWORD = "user", "pass"
    cache.delete(TOKEN_CACHE_KEY)
    return DigipayGateway(PaymentGateway(kind=GatewayKind.DIGIPAY, title="d"))


@pytest.fixture
def payment() -> MagicMock:
    payment = MagicMock(pk=42, amount=1000, ref_id="TRK", purchase_type=5)
    payment.order.number, payment.order.receiver_mobile = "PK1", "09120000000"
    payment.order.items.all.return_value = [MagicMock(sku="SKU1", brand_name="Bosch", quantity=2)]
    return payment


def _login() -> MagicMock:
    return _response(200, {"access_token": "TOKEN", "expires_in": 3599})


def test_start_logs_in_once_and_sends_the_rial_amount_with_the_basket(gateway, payment) -> None:
    ticket = _response(200, {"result": {"status": 0}, "ticket": "v2:abc", "redirectUrl": "https://pay/abc"})
    with patch(f"{HTTP}.post", return_value=_login()) as login, patch(f"{HTTP}.request", return_value=ticket) as call:
        result = gateway.start(payment, "http://cb")
        gateway.start(payment, "http://cb")
    assert login.call_count == 1
    assert login.call_args.kwargs["headers"]["Authorization"] == "Basic Y2lkOnNlY3JldA=="
    sent = call.call_args.kwargs
    assert sent["json"]["amount"] == 10_000 and sent["json"]["providerId"] == "42"
    assert sent["json"]["basketDetailsDto"]["items"] == [{"productCode": "SKU1", "brand": "Bosch", "productType": 1, "count": 2}]
    assert sent["headers"]["Authorization"] == "Bearer TOKEN" and "tickets/business?type=11" in call.call_args.args[1]
    assert (result.authority, result.redirect_url) == ("v2:abc", "https://pay/abc")


def test_start_without_redirect_url_is_an_error(gateway, payment) -> None:
    rejected = _response(200, {"result": {"status": 9031, "message": "no"}})
    with patch(f"{HTTP}.post", return_value=_login()), patch(f"{HTTP}.request", return_value=rejected):
        with pytest.raises(GatewayError):
            gateway.start(payment, "http://cb")


def test_expired_token_is_refreshed_once(gateway, payment) -> None:
    ticket = _response(200, {"ticket": "t", "redirectUrl": "u"})
    with patch(f"{HTTP}.post", return_value=_login()) as login, patch(f"{HTTP}.request", side_effect=[_response(401, {}), ticket]):
        gateway.start(payment, "http://cb")
    assert login.call_count == 2


def test_failed_login_is_an_error(gateway, payment) -> None:
    with patch(f"{HTTP}.post", return_value=_response(401, {})):
        with pytest.raises(GatewayError):
            gateway.start(payment, "http://cb")


CALLBACK = {"result": "SUCCESS", "trackingCode": "TRK", "providerId": "42", "amount": "10000", "type": "13"}
VERIFIED = {"result": {"status": 0}, "providerId": "42", "amount": 10_000, "trackingCode": "TRK"}


def test_verify_confirms_a_matching_callback_and_keeps_the_purchase_type(gateway, payment) -> None:
    with patch(f"{HTTP}.post", return_value=_login()), patch(f"{HTTP}.request", return_value=_response(200, VERIFIED)) as call:
        result = gateway.verify(payment, CALLBACK)
    assert call.call_args.args[1].endswith("purchases/verify?type=13")
    assert (result.ok, result.ref_id, result.purchase_type) == (True, "TRK", 13)


@pytest.mark.parametrize("override", [
    {"result": "FAILURE"}, {"amount": "9999"}, {"providerId": "7"}, {"trackingCode": ""}, {"type": ""},
])
def test_verify_rejects_a_callback_that_is_not_a_successful_match(gateway, payment, override) -> None:
    with patch(f"{HTTP}.request") as call:
        assert not gateway.verify(payment, {**CALLBACK, **override}).ok
    call.assert_not_called()


def test_verify_rejects_a_response_for_another_amount(gateway, payment) -> None:
    with patch(f"{HTTP}.post", return_value=_login()), patch(f"{HTTP}.request", return_value=_response(200, {**VERIFIED, "amount": 5})):
        assert not gateway.verify(payment, CALLBACK).ok


def test_verify_business_error_fails_but_unknown_outcome_raises(gateway, payment) -> None:
    with patch(f"{HTTP}.post", return_value=_login()):
        with patch(f"{HTTP}.request", return_value=_response(422, {"result": {"status": 9007}})):
            assert not gateway.verify(payment, CALLBACK).ok
        with patch(f"{HTTP}.request", return_value=_response(422, {"result": {"status": 9011}})):
            with pytest.raises(GatewayError):
                gateway.verify(payment, CALLBACK)


def test_deliver_sends_the_tracking_code_and_products(gateway, payment) -> None:
    with patch(f"{HTTP}.post", return_value=_login()), patch(f"{HTTP}.request", return_value=_response(200, {"result": {"status": 0}})) as call:
        gateway.deliver(payment, payment.order, 1_700_000_000_000, ["یخچال"])
    sent = call.call_args.kwargs["json"]
    assert call.call_args.args[1].endswith("purchases/deliver?type=5")
    assert sent == {"deliveryDate": 1_700_000_000_000, "invoiceNumber": "PK1", "trackingCode": "TRK", "products": ["یخچال"]}


@pytest.mark.django_db
def test_callback_accepts_a_post_body_and_redirects_with_see_other(client, settings) -> None:
    from apps.orders.models import Order
    from apps.accounts.models import User
    from apps.payments.models import Payment

    user = User.objects.create(mobile="09120000000", username="u")
    order = Order.objects.create(number="PK9", user=user, receiver_mobile="09120000000", items_total=1, total=1)
    fake = PaymentGateway.objects.create(kind=GatewayKind.FAKE, title="f")
    payment = Payment.objects.create(order=order, gateway=fake, amount=1)
    response = client.post(f"/api/payments/callback/{payment.pk}/", {"Status": "NOK"}, content_type="application/json")
    assert response.status_code == 303 and "order=PK9" in response["Location"]


@pytest.mark.django_db
def test_delivery_is_reported_only_for_paid_credit_purchases() -> None:
    from apps.accounts.models import User
    from apps.orders.models import Order, OrderItem
    from apps.payments.models import Payment, PaymentStatus
    from apps.payments.services.delivery import report_delivery

    user = User.objects.create(mobile="09120000000", username="u")
    order = Order.objects.create(number="PK8", user=user, receiver_mobile="09120000000", items_total=1, total=1)
    OrderItem.objects.create(order=order, title="یخچال", sku="S", brand_name="B", quantity=1, original_price=1, unit_price=1)
    gateway = PaymentGateway.objects.create(kind=GatewayKind.DIGIPAY, title="d")
    payment = Payment.objects.create(order=order, gateway=gateway, amount=1, status=PaymentStatus.PAID, ref_id="TRK", purchase_type=11)
    with patch("apps.payments.services.delivery.DigipayGateway.deliver") as deliver:
        report_delivery(order.pk)
        deliver.assert_not_called()
        payment.purchase_type = 5
        payment.save()
        report_delivery(order.pk)
    assert deliver.call_args.args[3] == ["یخچال"]
