import pytest
from unittest.mock import MagicMock, patch

from apps.payments.models import GatewayKind, Payment, PaymentGateway
from apps.payments.selectors.gateway import active_gateway
from apps.payments.services.gateways import ZarinpalGateway, ZibalGateway
from apps.payments.services.payment import callback_url


@pytest.mark.django_db
def test_fake_gateway_blocked_unless_allowed(settings) -> None:
    PaymentGateway.objects.create(kind=GatewayKind.FAKE, title="f", is_default=True)
    settings.PAYMENTS_ALLOW_FAKE = False
    assert active_gateway() is None
    settings.PAYMENTS_ALLOW_FAKE = True
    assert active_gateway() is not None


@pytest.mark.django_db
def test_zarinpal_start_and_verify() -> None:
    gateway = PaymentGateway.objects.create(kind=GatewayKind.ZARINPAL, title="z", merchant_id="m", sandbox=True)
    payment = MagicMock(amount=1000, authority="A1")
    payment.order.number, payment.order.receiver_mobile = "PK1", "09120000000"
    started = MagicMock()
    started.json.return_value = {"data": {"code": 100, "authority": "A1"}, "errors": []}
    with patch("apps.payments.services.gateways.httpx.post", return_value=started) as post:
        result = ZarinpalGateway(gateway).start(payment, "http://cb")
    sent = post.call_args.kwargs["json"]
    assert sent["amount"] == 1000 and sent["currency"] == "IRT"
    assert result.redirect_url.endswith("/pg/StartPay/A1") and "sandbox" in result.redirect_url
    verified = MagicMock()
    verified.json.return_value = {"data": {"code": 100, "ref_id": 99, "card_pan": "6037"}}
    with patch("apps.payments.services.gateways.httpx.post", return_value=verified):
        assert ZarinpalGateway(gateway).verify(payment, {"Status": "OK"}).ref_id == "99"
    assert not ZarinpalGateway(gateway).verify(payment, {"Status": "NOK"}).ok


@pytest.mark.django_db
def test_zibal_receives_the_toman_amount_converted_to_rial() -> None:
    gateway = PaymentGateway.objects.create(kind=GatewayKind.ZIBAL, title="zb", merchant_id="m", sandbox=True)
    payment = MagicMock(amount=1000)
    payment.order.number, payment.order.receiver_mobile = "PK1", "09120000000"
    started = MagicMock()
    started.json.return_value = {"result": 100, "trackId": 77}
    with patch("apps.payments.services.gateways.httpx.post", return_value=started) as post:
        ZibalGateway(gateway).start(payment, "http://cb")
    assert post.call_args.kwargs["json"]["amount"] == 10_000


@pytest.mark.django_db
def test_admin_gateway_hides_merchant_id() -> None:
    from apps.accounts.models import User
    from rest_framework.test import APIClient
    api = APIClient()
    api.force_authenticate(User.objects.create_superuser(username="root", password="pw-123456"))
    response = api.post("/api/admin/payments/gateways/", {"kind": "zarinpal", "title": "Z", "merchant_id": "SECRET-ID"}, format="json")
    assert response.status_code == 201 and "SECRET-ID" not in response.content.decode()


@pytest.mark.django_db
def test_fake_gateway_in_production_only_for_listed_mobiles(settings) -> None:
    from apps.accounts.models import User

    settings.PAYMENTS_ALLOW_FAKE = False
    PaymentGateway.objects.create(kind=GatewayKind.FAKE, title="f", test_mobiles="09130000001, 09130000002")
    tester = User.objects.create(mobile="09130000001", username="t1")
    customer = User.objects.create(mobile="09139999999", username="c1")
    assert active_gateway(tester) is not None
    assert active_gateway(customer) is None
    assert active_gateway() is None


@pytest.mark.django_db
def test_real_customers_keep_the_real_gateway_while_a_tester_uses_the_fake_one(settings) -> None:
    from apps.accounts.models import User

    settings.PAYMENTS_ALLOW_FAKE = False
    real = PaymentGateway.objects.create(kind=GatewayKind.ZARINPAL, title="z", merchant_id="m", is_default=True)
    fake = PaymentGateway.objects.create(kind=GatewayKind.FAKE, title="f", test_mobiles="09130000001")
    assert active_gateway(User.objects.create(mobile="09130000001", username="t1")) == fake
    assert active_gateway(User.objects.create(mobile="09139999999", username="c1")) == real


def _zibal_verify(body: dict) -> bool:
    gateway = PaymentGateway.objects.create(kind=GatewayKind.ZIBAL, title="zb", merchant_id="m", sandbox=True)
    payment = MagicMock(amount=1000, authority="77")
    payment.order.number = "PK1"
    verified = MagicMock()
    verified.json.return_value = body
    with patch("apps.payments.services.gateways.httpx.post", return_value=verified):
        return ZibalGateway(gateway).verify(payment, {"success": "1"}).ok


@pytest.mark.django_db
def test_zibal_verify_accepts_matching_amount_and_order() -> None:
    assert _zibal_verify({"result": 100, "amount": 10_000, "orderId": "PK1", "refNumber": 5})


@pytest.mark.django_db
@pytest.mark.parametrize("body", [
    {"result": 100, "amount": 9_000, "orderId": "PK1"},
    {"result": 100, "amount": 10_000, "orderId": "OTHER"},
    {"result": 100, "orderId": "PK1"},
])
def test_zibal_verify_rejects_mismatched_transactions(body: dict) -> None:
    assert not _zibal_verify(body)


@pytest.mark.django_db
def test_customer_choice_wins_over_the_default_but_never_picks_the_fake_gateway(settings) -> None:
    settings.PAYMENTS_ALLOW_FAKE = False
    zibal = PaymentGateway.objects.create(kind=GatewayKind.ZIBAL, title="zb", merchant_id="m", is_default=True)
    digipay = PaymentGateway.objects.create(kind=GatewayKind.DIGIPAY, title="dp")
    fake = PaymentGateway.objects.create(kind=GatewayKind.FAKE, title="f")
    assert active_gateway() == zibal
    assert active_gateway(gateway_id=digipay.pk) == digipay
    assert active_gateway(gateway_id=fake.pk) == zibal
    digipay.is_active = False
    digipay.save()
    assert active_gateway(gateway_id=digipay.pk) == zibal


@pytest.mark.django_db
def test_selectable_gateways_list_default_first_without_credentials() -> None:
    from apps.accounts.models import User
    from rest_framework.test import APIClient
    api = APIClient()
    api.force_authenticate(User.objects.create(mobile="09130000009", username="cust"))
    PaymentGateway.objects.create(kind=GatewayKind.DIGIPAY, title="dp")
    PaymentGateway.objects.create(kind=GatewayKind.ZIBAL, title="zb", merchant_id="SECRET", is_default=True)
    PaymentGateway.objects.create(kind=GatewayKind.FAKE, title="f")
    response = api.get("/api/payments/gateways/")
    assert [item["kind"] for item in response.json()["data"]] == ["zibal", "digipay"]
    assert "SECRET" not in response.content.decode()


@pytest.fixture
def pending_payment():
    from apps.accounts.models import User
    from apps.orders.models import Order

    user = User.objects.create(mobile="09120000000", username="u")
    order = Order.objects.create(number="PK7", user=user, receiver_mobile="09120000000", items_total=1000, total=1000)
    return Payment.objects.create(order=order, gateway=PaymentGateway.objects.create(kind=GatewayKind.FAKE, title="f"), amount=1000)


@pytest.mark.django_db
@pytest.mark.parametrize("query", ["", "?Status=NOK"])
def test_a_callback_without_the_token_never_cancels_the_order(client, pending_payment, query) -> None:
    response = client.get(f"/api/payments/callback/{pending_payment.pk}/{query}")
    pending_payment.refresh_from_db()
    assert response.status_code == 302 and pending_payment.status == "pending"
    assert pending_payment.order.status == "pending_payment"


@pytest.mark.django_db
def test_a_callback_with_a_wrong_token_is_not_found(client, pending_payment) -> None:
    assert client.get(f"/api/payments/callback/{pending_payment.pk}/{'0' * 32}/?Status=OK").status_code == 404
    pending_payment.refresh_from_db()
    assert pending_payment.status == "pending"


@pytest.mark.django_db
def test_the_gateway_return_url_settles_a_failure(client, pending_payment) -> None:
    client.get(f"{callback_url(pending_payment)}?Status=NOK")
    pending_payment.refresh_from_db()
    pending_payment.order.refresh_from_db()
    assert pending_payment.status == "failed" and pending_payment.order.status == "cancelled"
