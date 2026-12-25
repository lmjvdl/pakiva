import pytest
from django.core.management import CommandError, call_command
from rest_framework.test import APIClient

from apps.accounts.models import User
from apps.catalog.tests.factories import ProductFactory
from apps.common.live import live_snapshot, may_receive
from apps.common.realtime import EVENT_DEFS, EVENT_PERMISSIONS, publish_event
from apps.notifications.models import AdminNotification
from apps.owners.models import Owner
from apps.permissions.services.sync import collect_declared_permissions
from apps.rbac.models import Role
from apps.rbac.services.default_roles import DEFAULT_ROLES, ensure_default_roles

OWNER_FORBIDDEN_PREFIXES = (
    "auditlog.", "errorlog.", "marketplace.", "articles.", "banners.", "contact.", "sms.", "shipping.", "rbac.",
    "payments.gateway.", "returns.settings.", "tickets.department.",
)


def staff(role: str) -> User:
    call_command("create_staff", f"{role}-user", role=role, first_name="نام")
    return User.objects.get(username=f"{role}-user")


def api(user: User) -> APIClient:
    client = APIClient()
    client.force_authenticate(user)
    return client


@pytest.fixture
def seller(db) -> User:
    return staff("seller")


@pytest.fixture
def owner(db) -> User:
    return staff("shop-owner")


def test_every_role_codename_exists_and_the_shop_owner_has_everything_but_the_excluded_sections() -> None:
    declared = set(collect_declared_permissions())
    codenames = {role.slug: role.codenames for role in DEFAULT_ROLES}
    assert all(names <= declared for names in codenames.values())
    assert codenames["shop-owner"] == {name for name in declared if not name.startswith(OWNER_FORBIDDEN_PREFIXES)}


@pytest.mark.django_db
def test_an_edited_role_keeps_its_edits() -> None:
    role = Role.objects.get(slug="seller")
    role.permissions.clear()
    ensure_default_roles()
    assert role.permissions.count() == 0


SELLER_ALLOWED = [
    "catalog/products/", "catalog/products/freight-methods/", "catalog/brands/", "catalog/owners/", "catalog/categories/tree/", "inventory/stock/",
    "inventory/in-store-sales/", "treasury/money-accounts/", "orders/orders/", "returns/requests/", "support/tickets/", "support/tickets/assignees/",
    "support/departments/", "community/reviews/", "community/questions/", "community/comments/", "community/buyer-photos/", "community/surveys/",
    "community/feedback/", "content/articles/", "notifications/",
]
SELLER_DENIED = [
    "inventory/stock/overview/", "inventory/movements/", "inventory/receipts/", "inventory/units/", "accounting/accounts/", "treasury/vouchers/",
    "payments/payments/", "users/", "reports/overview/", "reports/customers/", "marketing/discount-codes/",
]
BOTH_DENIED = [
    "payments/gateways/", "sms/providers/", "sms/logs/", "shipping/providers/", "rbac/roles/", "audit/actions/", "errors/events/", "marketplace/marketplaces/",
    "content/banners/", "content/contact/", "returns/reasons/",
]


@pytest.mark.django_db
def test_seller_reaches_only_their_sections(seller) -> None:
    client = api(seller)
    assert {path: client.get(f"/api/admin/{path}").status_code for path in SELLER_ALLOWED} == dict.fromkeys(SELLER_ALLOWED, 200)
    denied = SELLER_DENIED + BOTH_DENIED
    assert {path: client.get(f"/api/admin/{path}").status_code for path in denied} == dict.fromkeys(denied, 403)
    assert client.post("/api/admin/support/departments/", {"name": "x"}, format="json").status_code == 403
    assert client.post("/api/admin/catalog/brands/", {"name": "x"}, format="json").status_code == 403


@pytest.mark.django_db
def test_shop_owner_reaches_all_but_the_excluded_sections(owner) -> None:
    client = api(owner)
    allowed = [path for path in SELLER_ALLOWED if path != "content/articles/"] + SELLER_DENIED
    assert {path: client.get(f"/api/admin/{path}").status_code for path in allowed} == dict.fromkeys(allowed, 200)
    denied = [*BOTH_DENIED, "content/articles/"]
    assert {path: client.get(f"/api/admin/{path}").status_code for path in denied} == dict.fromkeys(denied, 403)
    assert client.post("/api/admin/support/departments/", {"name": "x"}, format="json").status_code == 403


@pytest.mark.django_db
def test_seller_never_sees_or_changes_the_purchase_price(seller, owner) -> None:
    product = ProductFactory(price=1000, cost_price=700, stock=2)
    url = f"/api/admin/catalog/products/{product.pk}/"
    data = api(seller).get(url).json()["data"]
    assert "cost_price" not in data and "unit_profit" not in data
    assert api(owner).get(url).json()["data"]["cost_price"] == 700
    assert api(seller).patch(url, {"cost_price": 1, "price": 1100}, format="json").status_code == 200
    product.refresh_from_db()
    assert (product.price, product.cost_price) == (1100, 700)


@pytest.mark.django_db
def test_seller_editing_varieties_keeps_their_stored_cost_difference(seller) -> None:
    product = ProductFactory(price=1000, cost_price=700, stock=0)
    variant = product.variants.create(option_name="۱۲۸", stock=0, cost_delta=50)
    body = {"variants": [{"id": variant.pk, "option_name": "۱۲۸", "stock": 0, "price_delta": 10}]}
    assert api(seller).patch(f"/api/admin/catalog/products/{product.pk}/", body, format="json").status_code == 200
    variant.refresh_from_db()
    assert (variant.price_delta, variant.cost_delta) == (10, 50)


@pytest.mark.django_db
def test_seller_picks_product_owners_without_their_contact_details(seller) -> None:
    Owner.objects.create(name="الف", mobile="09120000000", note="محرمانه")
    assert all(set(row) == {"id", "name"} for row in api(seller).get("/api/admin/catalog/owners/").json()["data"]["results"])


def test_every_live_event_has_a_permission() -> None:
    assert set(EVENT_PERMISSIONS) == set(EVENT_DEFS)


@pytest.mark.django_db
def test_live_numbers_and_notifications_follow_the_role(seller, owner) -> None:
    AdminNotification.objects.all().delete()
    publish_event("low_stock", "کمبود")
    publish_event("service_error", "خطا")
    publish_event("order_placed", "سفارش")
    seen = {user.username: {row["key"] for row in api(user).get("/api/admin/notifications/").json()["data"]["results"]} for user in (seller, owner)}
    assert seen == {"seller-user": {"order_placed"}, "shop-owner-user": {"order_placed", "low_stock"}}
    snapshot = live_snapshot(seller.pk)
    assert snapshot and "open_tickets" in snapshot["counts"] and "low_stock" not in snapshot["counts"]
    assert snapshot["online"] is None and snapshot["notifications"]["unread"] == 1
    assert may_receive(seller.pk, "order_placed") and not may_receive(seller.pk, "service_error") and not may_receive(owner.pk, "admin_login_locked")


@pytest.mark.django_db
def test_staff_sign_in_to_the_panel_and_learn_their_permissions(seller) -> None:
    client = APIClient()
    login = {"username": seller.username, "password": "Pw-8189-test"}
    assert client.post("/api/admin/auth/login/", login).status_code == 401  # no password was set yet
    seller.set_password(login["password"])
    seller.save()
    response = client.post("/api/admin/auth/login/", login)
    assert response.status_code == 200
    permissions = response.json()["data"]["user"]["permissions"]
    assert "orders.order.view" in permissions and "catalog.product.cost" not in permissions


@pytest.mark.django_db
def test_create_staff_replaces_the_role_and_refuses_a_superuser_or_unknown_role(seller) -> None:
    call_command("create_staff", seller.username, role="shop-owner")
    assert [row.role.slug for row in seller.user_roles.all()] == ["shop-owner"]
    User.objects.create_superuser(username="root", password="pw-123456")
    for username, role in (("root", "seller"), ("x", "nope")):
        with pytest.raises(CommandError):
            call_command("create_staff", username, role=role)
