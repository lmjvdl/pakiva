import pytest
from django.utils import timezone
from datetime import timedelta
from unittest.mock import patch

from apps.catalog.models import Product
from apps.orders.models import Order, OrderStatus
from apps.orders.services.status import expire_pending_orders
from apps.payments.models import Payment, PaymentStatus
from apps.payments.services.payment import callback_url
from apps.sms.models import SmsLog


def fill_cart(api, product, qty=2) -> None:
    api.post("/api/cart/items/", {"product_id": product.pk, "quantity": qty}, format="json")


@pytest.mark.django_db
def test_quote_includes_shipping(api, address, product, shipping) -> None:
    fill_cart(api, product)
    data = api.post("/api/shop/checkout/quote/", {"address_id": address.pk}, format="json").json()["data"]
    # weight 1000g => 1kg => 30_000 + 10_000
    assert data["shipping_cost"] == 40_000 and data["total"] == 160_000 + 4_000 + 40_000


@pytest.mark.django_db
def test_full_paid_flow(api, address, product, shipping, gateway, paid_template, client=None) -> None:
    fill_cart(api, product, 3)
    response = api.post("/api/shop/checkout/", {"address_id": address.pk}, format="json")
    assert response.status_code == 201, response.json()
    number = response.json()["data"]["order_number"]
    url = response.json()["data"]["payment_url"]
    order = Order.objects.get(number=number)
    assert order.status == OrderStatus.PENDING_PAYMENT and Product.objects.get(pk=product.pk).stock == 7
    item = order.items.get()
    assert item.cost_price == 50_000 and item.unit_price == 80_000 and item.discount_percent == 20
    assert item.owner_name == product.owner.name

    callback = api.get(url.replace("http://localhost:8000", ""))
    assert callback.status_code == 302 and number in callback["Location"]
    order.refresh_from_db()
    product.refresh_from_db()
    assert order.status == OrderStatus.PROCESSING and product.sold_count == 3
    assert Payment.objects.get(order=order).status == PaymentStatus.PAID
    assert api.get("/api/cart/").json()["data"]["items"] == []
    assert SmsLog.objects.filter(text__contains=number).exists()
    # idempotent callback
    api.get(url.replace("http://localhost:8000", ""))
    product.refresh_from_db()
    assert product.sold_count == 3


@pytest.mark.django_db
def test_failed_payment_restocks(api, address, product, shipping, gateway) -> None:
    fill_cart(api, product, 2)
    data = api.post("/api/shop/checkout/", {"address_id": address.pk}, format="json").json()["data"]
    payment = Payment.objects.get(order__number=data["order_number"])
    api.get(f"{callback_url(payment)}?Status=NOK")
    order = Order.objects.get(number=data["order_number"])
    assert order.status == OrderStatus.CANCELLED and Product.objects.get(pk=product.pk).stock == 10


@pytest.mark.django_db
def test_checkout_without_gateway_cancels_and_restocks(api, address, product, shipping) -> None:
    fill_cart(api, product)
    response = api.post("/api/shop/checkout/", {"address_id": address.pk}, format="json")
    assert response.status_code == 503 and response.json()["message"]
    assert Product.objects.get(pk=product.pk).stock == 10
    assert Order.objects.get().status == OrderStatus.CANCELLED


@pytest.mark.django_db
def test_empty_cart_and_foreign_address_rejected(api, address, shipping, gateway, superuser=None) -> None:
    assert api.post("/api/shop/checkout/", {"address_id": address.pk}, format="json").status_code == 400
    assert api.post("/api/shop/checkout/", {"address_id": 9999}, format="json").status_code == 400


@pytest.mark.django_db
def test_expire_pending_orders(api, address, product, shipping, gateway) -> None:
    fill_cart(api, product)
    api.post("/api/shop/checkout/", {"address_id": address.pk}, format="json")
    Order.objects.update(created_at=timezone.now() - timedelta(hours=2))
    assert expire_pending_orders() == 1
    assert Product.objects.get(pk=product.pk).stock == 10


@pytest.mark.django_db
def test_user_sees_only_own_orders_without_cost(api, address, product, shipping, gateway) -> None:
    fill_cart(api, product)
    api.post("/api/shop/checkout/", {"address_id": address.pk}, format="json")
    listing = api.get("/api/shop/orders/")
    assert listing.json()["data"]["count"] == 1 and "cost_price" not in listing.content.decode()


@pytest.mark.django_db
def test_gateway_error_cancels_order(api, address, product, shipping, gateway) -> None:
    from apps.payments.services.gateways import GatewayError
    fill_cart(api, product)
    with patch("apps.payments.services.gateways.FakeGateway.start", side_effect=GatewayError("x")):
        response = api.post("/api/shop/checkout/", {"address_id": address.pk}, format="json")
    assert response.status_code == 502
    assert Order.objects.get().status == OrderStatus.CANCELLED


def _code(**overrides):
    from apps.marketing.models import DiscountCode, DiscountKind

    return DiscountCode.objects.create(**{"code": "OFF10", "kind": DiscountKind.PERCENT, "value": 10, **overrides})


@pytest.mark.django_db
def test_quote_applies_discount_code(api, address, product, shipping) -> None:
    _code()
    fill_cart(api, product)
    data = api.post("/api/shop/checkout/quote/", {"address_id": address.pk, "discount_code": " off10 "}, format="json").json()["data"]
    # items 160_000, 10% => 16_000 off; insurance 4_000; shipping 40_000
    assert data["discount_code"] == "OFF10" and data["discount_amount"] == 16_000 and data["total"] == 160_000 + 4_000 - 16_000 + 40_000


@pytest.mark.django_db
def test_quote_rejects_invalid_code_with_message(api, address, product, shipping) -> None:
    fill_cart(api, product)
    response = api.post("/api/shop/checkout/quote/", {"address_id": address.pk, "discount_code": "NOPE"}, format="json")
    assert response.status_code == 400 and response.json()["message"] == "کد تخفیف نامعتبر است."


@pytest.mark.django_db
def test_checkout_charges_discounted_total_and_counts_use(api, address, product, shipping, gateway) -> None:
    from apps.marketing.models import DiscountRedemption

    code = _code()
    fill_cart(api, product)
    number = api.post("/api/shop/checkout/", {"address_id": address.pk, "discount_code": "off10"}, format="json").json()["data"]["order_number"]
    order = Order.objects.get(number=number)
    assert order.discount_code == "OFF10" and order.discount_amount == 16_000 and order.total == 188_000
    assert Payment.objects.get(order=order).amount == 188_000
    code.refresh_from_db()
    assert code.used_count == 1 and DiscountRedemption.objects.get(order_number=number).amount == 16_000
    # per-user limit of 1: once the first order is paid, a second order with the same code is refused
    Order.objects.filter(pk=order.pk).update(status="paid")
    fill_cart(api, product)
    again = api.post("/api/shop/checkout/", {"address_id": address.pk, "discount_code": "OFF10"}, format="json")
    assert again.status_code == 400 and Order.objects.count() == 1


@pytest.mark.django_db
def test_cancelled_order_gives_the_code_use_back(api, address, product, shipping, gateway) -> None:
    code = _code()
    fill_cart(api, product)
    data = api.post("/api/shop/checkout/", {"address_id": address.pk, "discount_code": "OFF10"}, format="json").json()["data"]
    payment = Payment.objects.get(order__number=data["order_number"])
    api.get(f"{callback_url(payment)}?Status=NOK")
    code.refresh_from_db()
    assert code.used_count == 0
    fill_cart(api, product)
    assert api.post("/api/shop/checkout/quote/", {"address_id": address.pk, "discount_code": "OFF10"}, format="json").status_code == 200


@pytest.mark.django_db
@pytest.mark.parametrize(("header", "expected"), [("abc-123", "abc-123"), ("bad value!", ""), (None, "")])
def test_checkout_stores_valid_torob_click_id(api, address, product, shipping, gateway, header, expected) -> None:
    fill_cart(api, product)
    extra = {"HTTP_X_TOROB_CLID": header} if header else {}
    number = api.post("/api/shop/checkout/", {"address_id": address.pk}, format="json", **extra).json()["data"]["order_number"]
    assert Order.objects.get(number=number).torob_clid == expected


@pytest.mark.django_db
def test_new_checkout_cancels_the_abandoned_unpaid_order_and_frees_its_stock(api, address, product, shipping, gateway) -> None:
    fill_cart(api, product)
    first = api.post("/api/shop/checkout/", {"address_id": address.pk}, format="json").json()["data"]["order_number"]
    product.refresh_from_db()
    assert product.stock == 8
    api.post("/api/shop/checkout/quote/", {"address_id": address.pk}, format="json")
    assert Order.objects.get(number=first).status == "cancelled"
    product.refresh_from_db()
    assert product.stock == 10


@pytest.mark.django_db
def test_gateway_fee_is_added_to_the_goods_price(api, address, product, shipping) -> None:
    from decimal import Decimal

    from apps.payments.models import GatewayKind, PaymentGateway

    fee_gateway = PaymentGateway.objects.create(kind=GatewayKind.FAKE, title="کارمزدی", is_default=True, fee_percent=Decimal("9"))
    fill_cart(api, product)
    data = api.post("/api/shop/checkout/quote/", {"address_id": address.pk, "gateway_id": fee_gateway.pk}, format="json").json()["data"]
    goods = 160_000 + 4_000
    assert data["gateway_fee"] == 14_760 and data["total"] == goods + 14_760 + 40_000


@pytest.mark.django_db
def test_quote_prices_every_payment_method(api, address, product, shipping, settings) -> None:
    from decimal import Decimal

    from apps.payments.models import GatewayKind, PaymentGateway

    settings.PAYMENTS_ALLOW_FAKE = False
    settings.DIGIPAY_USERNAME = settings.DIGIPAY_PASSWORD = settings.DIGIPAY_CLIENT_ID = settings.DIGIPAY_CLIENT_SECRET = "x"
    PaymentGateway.objects.all().delete()
    PaymentGateway.objects.create(kind=GatewayKind.FAKE, title="f")
    PaymentGateway.objects.create(kind=GatewayKind.DIGIPAY, title="dp", fee_percent=Decimal("9"), fee_note="why")
    PaymentGateway.objects.create(kind=GatewayKind.ZIBAL, title="zb", merchant_id="SECRET", is_default=True)
    fill_cart(api, product)
    response = api.post("/api/shop/checkout/quote/", {"address_id": address.pk}, format="json")
    base = 160_000 + 4_000 + 40_000
    assert [(g["kind"], g["fee"], g["total"], g["fee_note"]) for g in response.json()["data"]["gateways"]] == [("zibal", 0, base, ""), ("digipay", 14_760, base + 14_760, "why")]
    assert "SECRET" not in response.content.decode()


@pytest.mark.django_db
def test_test_gateway_stays_first_for_its_allowed_mobiles(api, address, product, shipping, settings) -> None:
    from apps.payments.models import GatewayKind, PaymentGateway

    settings.PAYMENTS_ALLOW_FAKE = False
    PaymentGateway.objects.all().delete()
    PaymentGateway.objects.create(kind=GatewayKind.FAKE, title="f", test_mobiles=address.user.mobile)
    PaymentGateway.objects.create(kind=GatewayKind.ZIBAL, title="zb", merchant_id="m", is_default=True)
    fill_cart(api, product)
    data = api.post("/api/shop/checkout/quote/", {"address_id": address.pk}, format="json").json()["data"]
    assert [g["kind"] for g in data["gateways"]] == ["fake", "zibal"]
