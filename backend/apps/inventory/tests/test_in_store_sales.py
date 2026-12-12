from datetime import timedelta

import pytest
from django.utils import timezone

from apps.catalog.models import Product, ProductVariant
from apps.inventory.models import InStoreSale, MovementKind, StockMovement
from apps.inventory.tests.conftest import stocked_product, stocked_variants
from apps.inventory.tests.test_stock_api import BASE, rows, staff_with
from apps.reports.tests.conftest import at, make_order  # noqa: F401  (fixture helpers)

URL = f"{BASE}in-store-sales/"
RANGE = {"start": (timezone.localdate() - timedelta(days=6)).isoformat(), "end": timezone.localdate().isoformat()}


def sell(admin, product, variant=None, quantity=1, **extra):
    body = {"product": product.pk, "variant": variant.pk if variant else None, "quantity": quantity, **extra}
    return admin.post(URL, body, format="json")


@pytest.mark.django_db
def test_selling_one_black_unit_leaves_white_untouched_and_freezes_price_and_cost(admin) -> None:
    """Counter scenario: 3 white + 2 black, one black is sold over the counter."""
    product, variants = stocked_variants(سفید=3, مشکی=2)
    Product.objects.filter(pk=product.pk).update(price=1_000_000, cost_price=600_000, discount_percent=10)
    response = sell(admin, product, variants["مشکی"])
    assert response.status_code == 201 and response.json()["message"] == "فروش حضوری ثبت شد و از موجودی کم شد."
    product.refresh_from_db()
    for variant in variants.values():
        variant.refresh_from_db()
    assert (variants["سفید"].stock, variants["مشکی"].stock, product.stock) == (3, 1, 4)
    sale = InStoreSale.objects.get()
    assert (sale.unit_price, sale.original_price, sale.discount_percent, sale.cost_price, sale.color_name) == (900_000, 1_000_000, 10, 600_000, "مشکی")
    movement = sale.movement
    assert movement.kind == "in_store_sale" and movement.delta == -1 and movement.unit_cost == 600_000 and movement.actor is not None


@pytest.mark.django_db
def test_price_can_be_overridden_and_a_lower_price_counts_as_a_discount(admin) -> None:
    product = stocked_product(5, price=1_000_000, cost_price=600_000)
    sell(admin, product, quantity=2, unit_price=800_000)
    sale = InStoreSale.objects.get()
    assert (sale.unit_price, sale.original_price, sale.discount_percent, sale.quantity) == (800_000, 1_000_000, 20, 2)
    sell(admin, product, unit_price=1_200_000)
    assert InStoreSale.objects.latest("id").discount_percent == 0


@pytest.mark.django_db
def test_cannot_oversell_or_sell_a_color_product_without_a_color(admin) -> None:
    plain = stocked_product(2)
    assert sell(admin, plain, quantity=3).status_code == 400
    colored, _ = stocked_variants(سفید=2)
    assert sell(admin, colored).status_code == 400
    assert sell(admin, plain, quantity=0).status_code == 400
    assert not InStoreSale.objects.exists() and Product.objects.get(pk=plain.pk).stock == 2


@pytest.mark.django_db
def test_undo_returns_the_units_and_voids_the_sale(admin) -> None:
    product = stocked_product(5)
    sale_id = sell(admin, product, quantity=2).json()["data"]["id"]
    response = admin.post(f"{URL}{sale_id}/undo/")
    assert response.status_code == 200 and response.json()["message"] and response.json()["data"]["is_voided"] is True
    product.refresh_from_db()
    assert product.stock == 5
    kinds = list(StockMovement.objects.filter(product=product).order_by("id").values_list("kind", "delta"))
    assert kinds == [("initial", 5), ("in_store_sale", -2), ("in_store_sale_undo", 2)]
    again = admin.post(f"{URL}{sale_id}/undo/")
    assert again.status_code == 400 and Product.objects.get(pk=product.pk).stock == 5


@pytest.mark.django_db
def test_undo_is_refused_when_the_color_no_longer_exists(admin) -> None:
    product, variants = stocked_variants(سفید=2)
    sale_id = sell(admin, product, variants["سفید"]).json()["data"]["id"]
    ProductVariant.objects.filter(pk=variants["سفید"].pk).delete()
    assert admin.post(f"{URL}{sale_id}/undo/").status_code == 400


@pytest.mark.django_db
def test_recent_sales_list_and_filters(admin) -> None:
    a, b = stocked_product(5, title="الف"), stocked_product(5, title="ب")
    sell(admin, a)
    sell(admin, b)
    data = rows(admin.get(URL))
    assert [row["title"] for row in data] == ["ب", "الف"] and data[0]["total"] == data[0]["unit_price"] and data[0]["actor_name"]
    assert [row["title"] for row in rows(admin.get(URL, {"product": a.pk}))] == ["الف"]


@pytest.mark.django_db
def test_adjust_endpoint_no_longer_accepts_in_store_sales(admin) -> None:
    product = stocked_product(5)
    response = admin.post(f"{BASE}stock/adjust/", {"product": product.pk, "kind": "in_store_sale", "delta": -1}, format="json")
    assert response.status_code == 400 and Product.objects.get(pk=product.pk).stock == 5


@pytest.mark.django_db
def test_in_store_kinds_have_a_fixed_direction() -> None:
    from apps.common.exceptions import DomainError
    from apps.inventory.services.stock import change_stock

    product = stocked_product(3)
    with pytest.raises(DomainError):
        change_stock(product_id=product.pk, delta=1, kind=MovementKind.IN_STORE_SALE)
    with pytest.raises(DomainError):
        change_stock(product_id=product.pk, delta=-1, kind=MovementKind.IN_STORE_SALE_UNDO)


@pytest.mark.django_db
def test_permissions() -> None:
    product = stocked_product(5)
    viewer = staff_with("inventory.stock.view")
    assert viewer.get(URL).status_code == 200
    assert sell(viewer, product).status_code == 403
    assert staff_with("inventory.stock.manage").post(URL, {"product": product.pk, "quantity": 1}, format="json").status_code == 201


# ---- profit reports ----


@pytest.mark.django_db
def test_in_store_sales_are_part_of_the_profit_totals(admin, customer) -> None:
    make_order(customer, paid_at=at(1))  # web: revenue 240k, cost 150k
    product = stocked_product(10, price=1_000_000, cost_price=600_000)
    sell(admin, product, quantity=2)  # store: revenue 2,000,000, cost 1,200,000
    summary = admin.get("/api/admin/reports/sales/", RANGE).json()["data"]["summary"]
    assert summary["revenue"] == 240_000 + 2_000_000 and summary["cost"] == 150_000 + 1_200_000
    assert summary["profit"] == 90_000 + 800_000 and summary["units"] == 3 + 2 and summary["orders"] == 1 + 1
    assert summary["store_revenue"] == 2_000_000 and summary["store_profit"] == 800_000


@pytest.mark.django_db
def test_an_undone_sale_leaves_the_reports(admin) -> None:
    product = stocked_product(10, price=1_000_000, cost_price=600_000)
    sale_id = sell(admin, product).json()["data"]["id"]
    assert admin.get("/api/admin/reports/sales/", RANGE).json()["data"]["summary"]["revenue"] == 1_000_000
    admin.post(f"{URL}{sale_id}/undo/")
    summary = admin.get("/api/admin/reports/sales/", RANGE).json()["data"]["summary"]
    assert summary["revenue"] == 0 and summary["store_revenue"] == 0


@pytest.mark.django_db
def test_the_series_puts_store_sales_on_the_day_they_happened(admin) -> None:
    product = stocked_product(10, price=500_000, cost_price=300_000)
    sell(admin, product)
    InStoreSale.objects.update(sold_at=timezone.now() - timedelta(days=2))
    series = admin.get("/api/admin/reports/sales/", RANGE).json()["data"]["series"]
    assert [row["revenue"] for row in series].count(500_000) == 1 and sum(row["profit"] for row in series) == 200_000


@pytest.mark.django_db
def test_breakdowns_merge_web_and_store_lines_of_the_same_product(admin, customer) -> None:
    product = stocked_product(10, price=100_000, cost_price=50_000, sku="S1", title="یخچال")
    make_order(customer, paid_at=at(1), sku="S1", title="یخچال")  # 3 x 80k
    sell(admin, product, quantity=2)  # 2 x 100k
    rows_ = admin.get("/api/admin/reports/products/", RANGE).json()["data"]["table"]["rows"]
    row = next(r for r in rows_ if r["sku"] == "S1")
    assert row["revenue"] == 240_000 + 200_000 and row["units"] == 5
    brands = {r["brand_name"]: r["revenue"] for r in admin.get("/api/admin/reports/brands/", RANGE).json()["data"]["table"]["rows"]}
    assert brands[product.brand.name] == 200_000 and brands["آریا"] == 240_000
    categories = {r["product__category__name"] for r in admin.get("/api/admin/reports/categories/", RANGE).json()["data"]["table"]["rows"]}
    assert product.category.name in categories


@pytest.mark.django_db
def test_a_store_discount_shows_in_the_discount_report(admin) -> None:
    product = stocked_product(10, price=1_000_000, cost_price=600_000)
    sell(admin, product, unit_price=900_000)
    data = admin.get("/api/admin/reports/discounts/", RANGE).json()["data"]
    assert data["summary"]["discount_given"] == 100_000 and data["table"]["rows"][0]["sku"] == product.sku


@pytest.mark.django_db
def test_sales_outside_the_range_do_not_count(admin) -> None:
    product = stocked_product(10, price=1_000_000, cost_price=600_000)
    sell(admin, product)
    InStoreSale.objects.update(sold_at=timezone.now() - timedelta(days=30))
    assert admin.get("/api/admin/reports/sales/", RANGE).json()["data"]["summary"]["revenue"] == 0


@pytest.mark.django_db
def test_counter_uses_the_colors_own_price(admin) -> None:
    product, variants = stocked_variants(سفید=3, مشکی=2)
    Product.objects.filter(pk=product.pk).update(price=1_000_000, cost_price=600_000)
    ProductVariant.objects.filter(pk=variants["مشکی"].pk).update(price_delta=500_000)
    sale = sell(admin, product, variants["مشکی"]).json()["data"]
    assert sale["unit_price"] == 1_500_000
    stored = InStoreSale.objects.get(pk=sale["id"])
    assert stored.original_price == 1_500_000 and stored.discount_percent == 0
    listing = admin.get(f"{BASE}stock/").json()["data"]["results"][0]
    assert {v["color_name"]: v["final_price"] for v in listing["variants"]} == {"سفید": 1_000_000, "مشکی": 1_500_000}


@pytest.mark.django_db
def test_counter_sale_freezes_the_colors_own_cost(admin) -> None:
    product, variants = stocked_variants(سفید=3, مشکی=2)
    Product.objects.filter(pk=product.pk).update(price=1_000_000, cost_price=600_000)
    ProductVariant.objects.filter(pk=variants["مشکی"].pk).update(cost_delta=200_000)
    black = InStoreSale.objects.get(pk=sell(admin, product, variants["مشکی"]).json()["data"]["id"])
    white = InStoreSale.objects.get(pk=sell(admin, product, variants["سفید"]).json()["data"]["id"])
    assert (black.cost_price, white.cost_price) == (800_000, 600_000)
    assert black.movement.unit_cost == 800_000
