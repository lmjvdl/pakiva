from datetime import timedelta

import pytest
from django.utils import timezone

from apps.accounts.models import Address, User
from apps.geo.tests.helpers import tehran_city
from apps.orders.models import Order, OrderStatus

URL = "/api/admin/users/"


def _order(user: User, number: str, status: str, total: int) -> Order:
    return Order.objects.create(
        number=number, user=user, status=status, receiver_name="r", receiver_mobile="09120000000", province="p", city="c",
        postal_code="1234567890", address_line="a", items_total=total, total=total,
    )


@pytest.fixture
def admin(superuser):
    from rest_framework.test import APIClient

    client = APIClient()
    client.force_authenticate(superuser)
    return client


@pytest.fixture
def buyer(customer) -> User:
    _order(customer, "PK1", OrderStatus.DELIVERED, 300_000)
    _order(customer, "PK2", OrderStatus.PAID, 100_000)
    _order(customer, "PK3", OrderStatus.CANCELLED, 900_000)
    _order(customer, "PK4", OrderStatus.PENDING_PAYMENT, 700_000)
    return customer


@pytest.mark.django_db
def test_list_counts_only_real_purchases(admin, buyer) -> None:
    row = next(r for r in admin.get(URL).json()["data"]["results"] if r["id"] == buyer.pk)
    assert row["orders_count"] == 2 and row["total_spent"] == 400_000 and row["last_order_at"]


@pytest.mark.django_db
def test_users_without_orders_have_zero_spent(admin, customer) -> None:
    row = next(r for r in admin.get(URL).json()["data"]["results"] if r["id"] == customer.pk)
    assert row["orders_count"] == 0 and row["total_spent"] == 0 and row["last_order_at"] is None


@pytest.mark.django_db
def test_has_orders_filter_search_and_ordering(admin, buyer, superuser) -> None:
    ids = lambda response: [r["id"] for r in response.json()["data"]["results"]]  # noqa: E731
    assert ids(admin.get(URL, {"has_orders": "true"})) == [buyer.pk]
    assert buyer.pk not in ids(admin.get(URL, {"has_orders": "false"}))
    assert ids(admin.get(URL, {"search": "0912"})) == [buyer.pk]
    assert ids(admin.get(URL, {"ordering": "-total_spent"}))[0] == buyer.pk


@pytest.mark.django_db
def test_detail_has_addresses_orders_and_average(admin, buyer) -> None:
    tehran = tehran_city()
    Address.objects.create(user=buyer, title="خانه", receiver_name="r", receiver_mobile="09120000000", province=tehran.province, city=tehran, postal_code="1234567890", address_line="x")
    data = admin.get(f"{URL}{buyer.pk}/").json()["data"]
    assert data["average_order"] == 200_000
    assert [a["title"] for a in data["addresses"]] == ["خانه"] and data["addresses"][0]["city_name"]
    assert {o["number"] for o in data["recent_orders"]} == {"PK1", "PK2", "PK3", "PK4"}
    assert "password" not in data


@pytest.mark.django_db
def test_summary_counts(admin, buyer, superuser) -> None:
    User.objects.create(username="old", mobile="09130000000", is_active=False, date_joined=timezone.now() - timedelta(days=90))
    data = admin.get(f"{URL}summary/").json()["data"]
    assert data == {"total": 3, "active": 2, "inactive": 1, "new": 2, "buyers": 1}


@pytest.mark.django_db
def test_admin_can_edit_profile_and_deactivate_a_customer(admin, customer) -> None:
    response = admin.patch(f"{URL}{customer.pk}/", {"first_name": "علی", "is_active": False}, format="json")
    assert response.status_code == 200
    customer.refresh_from_db()
    assert customer.first_name == "علی" and customer.is_active is False


@pytest.mark.django_db
def test_cannot_deactivate_self_or_a_superuser(admin, superuser) -> None:
    other = User.objects.create_superuser(username="second", password="pw-123456")
    for target in (superuser, other):
        response = admin.patch(f"{URL}{target.pk}/", {"is_active": False}, format="json")
        assert response.status_code == 400 and response.json()["message"]
        target.refresh_from_db()
        assert target.is_active


@pytest.mark.django_db
def test_mobile_and_superuser_flag_are_read_only(admin, customer) -> None:
    admin.patch(f"{URL}{customer.pk}/", {"mobile": "09999999999", "is_superuser": True}, format="json")
    customer.refresh_from_db()
    assert customer.mobile == "09120000000" and not customer.is_superuser


@pytest.mark.django_db
def test_non_admin_is_rejected(auth_client, customer) -> None:
    assert auth_client.get(URL).status_code == 403
    assert auth_client.get(f"{URL}summary/").status_code == 403
