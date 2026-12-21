from apps.orders.models import Order
from apps.returns.services.workflow import _after_order_discount


def test_refund_takes_the_orders_discount_share_off() -> None:
    order = Order(items_total=200_000, discount_amount=20_000)
    assert _after_order_discount(order, 100_000) == 90_000
    assert _after_order_discount(Order(items_total=200_000), 100_000) == 100_000
