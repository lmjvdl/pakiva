from datetime import timedelta

import pytest
from django.utils import timezone

from apps.orders.models import Order
from apps.returns import messages
from apps.returns.models import ReturnPolicy
from apps.returns.selectors.eligibility import order_return_state
from apps.returns.tests.conftest import make_order


def state(order: Order, **policy: object):
    fresh = Order.objects.prefetch_related("items__return_items__request", "events").get(pk=order.pk)
    return order_return_state(fresh, ReturnPolicy(**policy))


@pytest.mark.django_db
def test_delivered_order_inside_window_is_eligible(order) -> None:
    result = state(order)
    assert result.eligible and result.message == messages.ELIGIBLE
    assert list(result.remaining.values()) == [3]
    assert result.deadline > timezone.now()


@pytest.mark.django_db
def test_order_not_delivered_yet(user) -> None:
    result = state(make_order(user, delivered_days_ago=None))
    assert not result.eligible and result.message == messages.ORDER_NOT_DELIVERED


@pytest.mark.django_db
def test_window_expired(user) -> None:
    result = state(make_order(user, delivered_days_ago=8), window_days=7)
    assert not result.eligible and result.message == messages.WINDOW_EXPIRED


@pytest.mark.django_db
def test_window_follows_the_policy(user) -> None:
    assert state(make_order(user, delivered_days_ago=8), window_days=10).eligible


@pytest.mark.django_db
def test_disabled_policy_blocks_everything(order) -> None:
    assert state(order, is_enabled=False).message == messages.RETURNS_DISABLED


@pytest.mark.django_db
def test_non_returnable_lines_leave_nothing_to_return(user) -> None:
    result = state(make_order(user, returnable=False))
    assert not result.eligible and result.message == messages.NOTHING_TO_RETURN


@pytest.mark.django_db
def test_deadline_is_counted_from_delivery(user) -> None:
    order = make_order(user, delivered_days_ago=2)
    assert abs(state(order, window_days=7).deadline - (timezone.now() + timedelta(days=5))) < timedelta(minutes=1)
