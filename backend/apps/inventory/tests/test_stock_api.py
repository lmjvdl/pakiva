import itertools
from datetime import timedelta

import pytest
from django.utils import timezone
from rest_framework.test import APIClient

from apps.accounts.models import User
from apps.catalog.models import Product, ProductVariant
from apps.catalog.tests.factories import ProductFactory
from apps.inventory.models import MovementKind, StockMovement
from apps.inventory.services.stock import change_stock
from apps.inventory.tests.conftest import stocked_product, stocked_variants
from apps.permissions.models import Permission
from apps.permissions.services.sync import sync_permissions
from apps.rbac.models import Role, UserRole

BASE = "/api/admin/inventory/"
_staff_seq = itertools.count(1)


def rows(response) -> list[dict]:
    return response.json()["data"]["results"]


def staff_with(*codenames: str) -> APIClient:
    sync_permissions()
    number = next(_staff_seq)
    user = User.objects.create(username=f"0913000{number:04d}", mobile=f"0913000{number:04d}", is_staff=True)
    role = Role.objects.create(slug=f"keeper-{number}", title="انباردار")
    role.permissions.set(Permission.objects.filter(codename__in=codenames))
    UserRole.objects.create(user=user, role=role)
    client = APIClient()
    client.force_authenticate(user)
    return client


@pytest.mark.django_db
def test_stock_list_shows_status_colors_and_low_level(admin, settings) -> None:
    settings.LOW_STOCK_THRESHOLD = 5
    stocked_product(0, title="ناموجود")
    stocked_product(3, title="کم")
    stocked_product(50, title="خوب")
    product, _ = stocked_variants(سفید=4, مشکی=2)
    by_title = {r["title"]: r for r in rows(admin.get(f"{BASE}stock/"))}
    assert by_title["ناموجود"]["status"] == "out" and by_title["کم"]["status"] == "low" and by_title["خوب"]["status"] == "ok"
    colored = by_title[product.title]
    assert colored["stock"] == 6 and {v["color_name"]: v["stock"] for v in colored["variants"]} == {"سفید": 4, "مشکی": 2}
    assert by_title["کم"]["low_level"] == 5


@pytest.mark.django_db
def test_status_filter_uses_each_products_own_reorder_level(admin, settings) -> None:
    settings.LOW_STOCK_THRESHOLD = 2
    custom = stocked_product(10, title="حد سفارش بالا", reorder_level=15)
    stocked_product(10, title="پیش‌فرض")
    low = [r["id"] for r in rows(admin.get(f"{BASE}stock/", {"status": "low"}))]
    ok = [r["title"] for r in rows(admin.get(f"{BASE}stock/", {"status": "ok"}))]
    assert low == [custom.pk] and ok == ["پیش‌فرض"]


@pytest.mark.django_db
def test_search_and_ordering(admin) -> None:
    stocked_product(7, title="یخچال", sku="FR-1")
    stocked_product(2, title="جاروبرقی", sku="VC-1")
    assert [r["sku"] for r in rows(admin.get(f"{BASE}stock/", {"search": "VC-1"}))] == ["VC-1"]
    assert [r["stock"] for r in rows(admin.get(f"{BASE}stock/", {"ordering": "stock"}))] == [2, 7]


@pytest.mark.django_db
def test_overview_numbers(admin, settings) -> None:
    settings.LOW_STOCK_THRESHOLD = 5
    stocked_product(0, price=1000, cost_price=600)
    stocked_product(3, price=2000, cost_price=1000)
    stocked_product(10, price=3000, cost_price=2000)
    ProductFactory(stock=99, is_active=False)
    data = admin.get(f"{BASE}stock/overview/").json()["data"]
    assert data["products"] == 3 and data["units"] == 13 and data["out_of_stock"] == 1 and data["low_stock"] == 1
    assert data["cost_value"] == 3 * 1000 + 10 * 2000 and data["retail_value"] == 3 * 2000 + 10 * 3000
    assert data["open_stocktakes"] == 0 and data["draft_receipts"] == 0


@pytest.mark.django_db
def test_adjust_increases_and_records_actor_and_note(admin) -> None:
    product = stocked_product(5)
    response = admin.post(f"{BASE}stock/adjust/", {"product": product.pk, "kind": "return", "delta": 2, "note": "برگشت از مشتری"}, format="json")
    assert response.status_code == 201 and response.json()["message"]
    product.refresh_from_db()
    movement = StockMovement.objects.latest("id")
    assert product.stock == 7 and movement.kind == "return" and movement.note == "برگشت از مشتری" and movement.actor is not None


@pytest.mark.django_db
def test_adjust_a_color(admin) -> None:
    product, variants = stocked_variants(سفید=4)
    admin.post(f"{BASE}stock/adjust/", {"product": product.pk, "variant": variants["سفید"].pk, "kind": "damage", "delta": -1}, format="json")
    product.refresh_from_db()
    assert product.stock == 3


@pytest.mark.django_db
@pytest.mark.parametrize(
    "body",
    [
        {"kind": "adjustment", "delta": 0},
        {"kind": "damage", "delta": 3},
        {"kind": "return", "delta": -3},
        {"kind": "adjustment", "delta": -99},
        {"kind": "order_reserve", "delta": -1},
        {"kind": "receipt", "delta": 1},
    ],
)
def test_adjust_rejects_invalid_requests(admin, body) -> None:
    product = stocked_product(5)
    response = admin.post(f"{BASE}stock/adjust/", {"product": product.pk, **body}, format="json")
    assert response.status_code == 400 and response.json()["success"] is False
    product.refresh_from_db()
    assert product.stock == 5


@pytest.mark.django_db
def test_adjust_requires_the_color_for_color_products(admin) -> None:
    product, _ = stocked_variants(سفید=4)
    response = admin.post(f"{BASE}stock/adjust/", {"product": product.pk, "kind": "adjustment", "delta": 1}, format="json")
    assert response.status_code == 400 and response.json()["message"]


@pytest.mark.django_db
def test_reorder_level(admin) -> None:
    product = stocked_product(5)
    response = admin.post(f"{BASE}stock/reorder-level/", {"product": product.pk, "reorder_level": 12}, format="json")
    assert response.status_code == 200 and response.json()["data"]["low_level"] == 12
    assert admin.post(f"{BASE}stock/reorder-level/", {"product": product.pk, "reorder_level": -1}, format="json").status_code == 400


@pytest.mark.django_db
def test_movement_history_filters(admin) -> None:
    a, b = stocked_product(5), stocked_product(5)
    change_stock(product_id=a.pk, delta=-2, kind=MovementKind.DAMAGE, reference="R-9")
    old = change_stock(product_id=b.pk, delta=3, kind=MovementKind.RECEIPT)
    StockMovement.objects.filter(pk=old.pk).update(created_at=timezone.now() - timedelta(days=10))
    ids = lambda params: {r["id"] for r in rows(admin.get(f"{BASE}movements/", params))}  # noqa: E731
    cutoff = (timezone.now() - timedelta(days=3)).date().isoformat()
    assert len(ids({"product": a.pk})) == 2
    assert len(ids({"kind": "damage,receipt"})) == 2 and len(ids({"kind": "damage"})) == 1
    assert ids({"reference": "R-9"}) == {StockMovement.objects.get(reference="R-9").pk}
    assert ids({"date_from": cutoff}) == ids({}) - {old.pk}
    assert ids({"date_to": cutoff}) == {old.pk}
    assert len(ids({"search": a.sku})) == 2


@pytest.mark.django_db
def test_movement_rows_are_labelled_and_newest_first(admin) -> None:
    product = stocked_product(5)
    change_stock(product_id=product.pk, delta=-1, kind=MovementKind.LOSS)
    data = rows(admin.get(f"{BASE}movements/", {"product": product.pk}))
    assert data[0]["kind_label"] == "مفقودی" and data[0]["delta"] == -1 and data[0]["balance_after"] == 4
    assert data[0]["actor_name"] == "سیستم" and data[1]["kind"] == "initial"


@pytest.mark.django_db
def test_movement_history_is_read_only(admin) -> None:
    movement = change_stock(product_id=stocked_product(1).pk, delta=1, kind=MovementKind.RECEIPT)
    assert admin.delete(f"{BASE}movements/{movement.pk}/").status_code == 405
    assert admin.patch(f"{BASE}movements/{movement.pk}/", {"delta": 50}, format="json").status_code == 405
    assert admin.post(f"{BASE}movements/", {}, format="json").status_code == 405


@pytest.mark.django_db
def test_audit_detects_and_fixes_a_counter_changed_behind_the_ledgers_back(admin) -> None:
    healthy = stocked_product(5)
    broken = stocked_product(5)
    Product.objects.filter(pk=broken.pk).update(stock=9)
    result = admin.get(f"{BASE}stock/audit/").json()["data"]
    assert result["count"] == 1 and result["results"][0]["product"] == broken.pk and result["results"][0]["difference"] == 4
    assert admin.post(f"{BASE}stock/audit/fix/").status_code == 200
    assert admin.get(f"{BASE}stock/audit/").json()["data"]["count"] == 0
    broken.refresh_from_db()
    healthy.refresh_from_db()
    assert broken.stock == 9 and healthy.stock == 5
    assert StockMovement.objects.filter(kind="reconciliation").get().delta == 4


@pytest.mark.django_db
def test_audit_repairs_a_color_product_total_and_color_ledger(admin) -> None:
    product, variants = stocked_variants(سفید=5, مشکی=3)
    ProductVariant.objects.filter(pk=variants["سفید"].pk).update(stock=6)  # counter drifted
    Product.objects.filter(pk=product.pk).update(stock=100)  # derived total drifted too
    assert admin.get(f"{BASE}stock/audit/").json()["data"]["count"] >= 2
    admin.post(f"{BASE}stock/audit/fix/")
    product.refresh_from_db()
    assert product.stock == 9 and admin.get(f"{BASE}stock/audit/").json()["data"]["count"] == 0


@pytest.mark.django_db
def test_clean_data_has_no_mismatch(admin) -> None:
    stocked_product(5)
    stocked_variants(سفید=2, مشکی=2)
    response = admin.get(f"{BASE}stock/audit/").json()
    assert response["data"]["count"] == 0 and response["message"]


@pytest.mark.django_db
def test_permissions_split_view_from_manage() -> None:
    viewer = staff_with("inventory.stock.view")
    product = stocked_product(5)
    assert viewer.get(f"{BASE}stock/").status_code == 200
    assert viewer.get(f"{BASE}movements/").status_code == 200
    assert viewer.post(f"{BASE}stock/adjust/", {"product": product.pk, "kind": "adjustment", "delta": 1}, format="json").status_code == 403
    assert viewer.post(f"{BASE}stock/audit/fix/").status_code == 403
    assert viewer.post(f"{BASE}stock/reorder-level/", {"product": product.pk, "reorder_level": 3}, format="json").status_code == 403


@pytest.mark.django_db
def test_cost_is_hidden_without_the_cost_permission() -> None:
    stocked_product(5, cost_price=777)
    viewer = staff_with("inventory.stock.view")
    assert rows(viewer.get(f"{BASE}stock/"))[0]["cost_price"] is None
    with_cost = staff_with("inventory.stock.view", "catalog.product.cost")
    assert rows(with_cost.get(f"{BASE}stock/"))[0]["cost_price"] == 777


@pytest.mark.django_db
def test_customers_and_guests_are_rejected(customer_client) -> None:
    assert customer_client.get(f"{BASE}stock/").status_code == 403
    assert customer_client.get(f"{BASE}movements/").status_code == 403
    assert customer_client.get(f"{BASE}stock/overview/").status_code == 403
    assert APIClient().get(f"{BASE}stock/").status_code in (401, 403)


@pytest.mark.django_db
def test_public_product_api_never_exposes_cost_or_ledger() -> None:
    product = stocked_product(5, cost_price=555)
    body = APIClient().get(f"/api/catalog/products/{product.slug}/").content.decode()
    assert "cost_price" not in body and "reorder_level" not in body and "unit_cost" not in body


@pytest.mark.django_db
def test_live_counter_and_report_respect_the_per_product_level(admin, settings) -> None:
    from apps.reports.selectors.others import inventory_report, live_counters

    settings.LOW_STOCK_THRESHOLD = 2
    stocked_product(10, reorder_level=15)  # low because of its own level
    stocked_product(10)  # fine under the global level
    stocked_product(1)  # low under the global level
    assert live_counters()["low_stock"] == 2
    summary = inventory_report()["summary"]
    assert summary["low_stock"] == 2 and len(inventory_report()["rows"]) == 2


@pytest.mark.django_db
def test_in_store_sale_of_one_black_unit_leaves_the_rest_untouched(admin) -> None:
    """Counter scenario: 3 white + 2 black, one black is sold over the counter."""
    product, variants = stocked_variants(سفید=3, مشکی=2)
    response = admin.post(f"{BASE}stock/adjust/", {"product": product.pk, "variant": variants["مشکی"].pk, "kind": "in_store_sale", "delta": -1}, format="json")
    assert response.status_code == 201 and response.json()["message"] == "فروش حضوری ثبت شد و از موجودی کم شد."
    product.refresh_from_db()
    for variant in variants.values():
        variant.refresh_from_db()
    assert (variants["سفید"].stock, variants["مشکی"].stock, product.stock) == (3, 1, 4)
    movement = StockMovement.objects.latest("id")
    assert movement.kind == "in_store_sale" and movement.color_name == "مشکی" and movement.delta == -1 and movement.actor is not None
    assert rows(admin.get(f"{BASE}movements/", {"kind": "in_store_sale"}))[0]["kind_label"] == "فروش حضوری"


@pytest.mark.django_db
def test_in_store_sale_cannot_add_stock_or_sell_more_than_there_is(admin) -> None:
    product = stocked_product(2)
    assert admin.post(f"{BASE}stock/adjust/", {"product": product.pk, "kind": "in_store_sale", "delta": 1}, format="json").status_code == 400
    assert admin.post(f"{BASE}stock/adjust/", {"product": product.pk, "kind": "in_store_sale", "delta": -3}, format="json").status_code == 400
    product.refresh_from_db()
    assert product.stock == 2


@pytest.mark.django_db
def test_a_mistaken_in_store_sale_can_be_undone_and_stays_in_the_history(admin) -> None:
    product = stocked_product(5)
    admin.post(f"{BASE}stock/adjust/", {"product": product.pk, "kind": "in_store_sale", "delta": -2}, format="json")
    admin.post(f"{BASE}stock/adjust/", {"product": product.pk, "kind": "adjustment", "delta": 2, "note": "برگشت فروش حضوری"}, format="json")
    product.refresh_from_db()
    assert product.stock == 5 and StockMovement.objects.filter(product=product).count() == 3


@pytest.mark.django_db
def test_stock_list_can_be_ordered_by_best_sellers_for_the_counter(admin) -> None:
    stocked_product(5, title="کم‌فروش", sold_count=1)
    stocked_product(5, title="پرفروش", sold_count=90)
    assert [r["title"] for r in rows(admin.get(f"{BASE}stock/", {"ordering": "-sold_count"}))] == ["پرفروش", "کم‌فروش"]
