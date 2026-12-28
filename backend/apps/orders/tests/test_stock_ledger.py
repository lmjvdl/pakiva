import pytest
from django.db.models import Sum

from apps.catalog.services.variant import sync_variants
from apps.inventory.models import MovementKind, StockMovement
from apps.inventory.services.stock import change_stock
from apps.orders.models import Order
from apps.orders.services.status import cancel_pending_order, change_status, expire_pending_orders
from apps.payments.models import Payment
from apps.payments.services.payment import callback_url


def checkout(api, address, product, quantity: int = 2) -> Order:
    api.post("/api/cart/items/", {"product_id": product.pk, "quantity": quantity}, format="json")
    response = api.post("/api/shop/checkout/", {"address_id": address.pk}, format="json")
    return Order.objects.get(number=response.json()["data"]["order_number"])


@pytest.fixture(autouse=True)
def _book_opening_stock(product) -> None:
    """The fixture product starts with 10 units set directly; book them so the ledger matches."""
    StockMovement.objects.create(product=product, product_title=product.title, sku=product.sku, kind="initial", delta=10, balance_after=10)


@pytest.mark.django_db
def test_checkout_reserves_through_the_ledger(api, address, product, shipping, gateway) -> None:
    order = checkout(api, address, product, 3)
    movement = StockMovement.objects.filter(kind=MovementKind.ORDER_RESERVE).get()
    assert movement.delta == -3 and movement.balance_after == 7 and movement.reference == order.number


@pytest.mark.django_db
def test_failed_payment_releases_through_the_ledger(api, address, product, shipping, gateway) -> None:
    order = checkout(api, address, product, 2)
    payment = Payment.objects.get(order=order)
    api.get(f"{callback_url(payment)}?Status=NOK")
    release = StockMovement.objects.filter(kind=MovementKind.ORDER_RELEASE).get()
    assert release.delta == 2 and release.balance_after == 10 and release.reference == order.number
    assert StockMovement.objects.filter(product=product).aggregate(t=Sum("delta"))["t"] == 10


@pytest.mark.django_db
def test_cancelling_twice_releases_once(api, address, product, shipping, gateway) -> None:
    order = checkout(api, address, product, 2)
    cancel_pending_order(order.pk)
    cancel_pending_order(order.pk)
    assert StockMovement.objects.filter(kind=MovementKind.ORDER_RELEASE).count() == 1


@pytest.mark.django_db
def test_expiry_releases_stock(api, address, product, shipping, gateway, settings) -> None:
    settings.ORDER_PENDING_EXPIRE_MINUTES = 0
    checkout(api, address, product, 4)
    assert expire_pending_orders() == 1
    product.refresh_from_db()
    assert product.stock == 10 and StockMovement.objects.filter(kind=MovementKind.ORDER_RELEASE, delta=4).exists()


@pytest.mark.django_db
def test_admin_cancelling_a_paid_order_returns_the_units(api, address, product, shipping, gateway) -> None:
    order = checkout(api, address, product, 2)
    Order.objects.filter(pk=order.pk).update(status="paid")
    change_status(Order.objects.get(pk=order.pk), "cancelled")
    product.refresh_from_db()
    assert product.stock == 10
    assert StockMovement.objects.filter(kind=MovementKind.ORDER_RELEASE, reference=order.number).count() == 1


@pytest.mark.django_db
def test_checkout_after_a_write_off_never_sells_units_that_are_gone(api, address, product, shipping, gateway) -> None:
    api.post("/api/cart/items/", {"product_id": product.pk, "quantity": 2}, format="json")
    change_stock(product_id=product.pk, delta=-9, kind=MovementKind.LOSS)
    order = Order.objects.get(number=api.post("/api/shop/checkout/", {"address_id": address.pk}, format="json").json()["data"]["order_number"])
    product.refresh_from_db()
    assert order.items.get().quantity == 1 and product.stock == 0
    assert StockMovement.objects.filter(product=product).aggregate(t=Sum("delta"))["t"] == 0


@pytest.mark.django_db
def test_out_of_stock_sms_goes_out_only_when_the_order_is_paid(api, address, product, shipping, gateway, django_capture_on_commit_callbacks) -> None:
    from apps.orders.services.status import mark_order_paid
    from apps.sms.models import SmsAdminRecipient, SmsLog

    SmsAdminRecipient.objects.create(title="A", mobile="09120000001")
    with django_capture_on_commit_callbacks(execute=True):
        order = checkout(api, address, product, 10)
    assert not SmsLog.objects.filter(mobile="09120000001").exists()
    cancel_pending_order(order.pk)
    assert not SmsLog.objects.filter(mobile="09120000001").exists()
    response = api.post("/api/shop/checkout/", {"address_id": address.pk}, format="json")
    order = Order.objects.get(number=response.json()["data"]["order_number"])
    with django_capture_on_commit_callbacks(execute=True):
        mark_order_paid(order.pk)
    assert SmsLog.objects.filter(mobile="09120000001", text__contains=product.title).exists()


@pytest.mark.django_db
def test_cart_still_shows_units_held_by_the_users_own_unpaid_order(api, address, product, shipping, gateway) -> None:
    checkout(api, address, product, 10)
    product.refresh_from_db()
    assert product.stock == 0
    line = api.get("/api/cart/").json()["data"]["items"][0]
    assert line["available"] is True and line["quantity"] == 10


@pytest.mark.django_db
def test_order_line_keeps_the_variety_and_cancelling_returns_it(api, address, product, shipping, gateway) -> None:
    sync_variants(product, [{"option_name": "الف", "stock": 6}, {"option_name": "ب", "stock": 4}])
    variant = product.variants.get(option_name="ب")
    api.post("/api/cart/items/", {"product_id": product.pk, "variant_id": variant.pk, "quantity": 3}, format="json")
    order = Order.objects.get(number=api.post("/api/shop/checkout/", {"address_id": address.pk}, format="json").json()["data"]["order_number"])
    variant.refresh_from_db()
    assert order.items.get().variant_label == "ب" and variant.stock == 1
    cancel_pending_order(order.pk)
    variant.refresh_from_db()
    assert variant.stock == 4


@pytest.mark.django_db
def test_order_from_before_a_split_can_still_expire(api, address, product, shipping, gateway, settings) -> None:
    settings.ORDER_PENDING_EXPIRE_MINUTES = 0
    checkout(api, address, product, 4)
    product.refresh_from_db()
    sync_variants(product, [{"option_name": "الف", "stock": 6}])
    assert expire_pending_orders() == 1
    product.refresh_from_db()
    assert product.stock == 6
