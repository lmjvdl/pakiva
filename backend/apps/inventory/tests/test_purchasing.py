import pytest

from apps.catalog.models import Product
from apps.inventory.models import ReceiptStatus, StockMovement, StockReceipt, Supplier
from apps.inventory.services.receipt import weighted_average_cost
from apps.inventory.tests.conftest import stocked_product, stocked_variants
from apps.inventory.tests.test_stock_api import staff_with

BASE = "/api/admin/inventory/"


def make_receipt(admin, lines: list[dict], **extra):
    return admin.post(f"{BASE}receipts/", {"lines": lines, **extra}, format="json")


@pytest.mark.parametrize(
    ("stock", "cost", "quantity", "unit_cost", "expected"),
    [(0, 0, 10, 500, 500), (10, 100, 10, 200, 150), (3, 100, 1, 200, 125), (0, 999, 4, 10, 10), (10, 100, 0, 5, 100)],
)
def test_weighted_average_cost(stock, cost, quantity, unit_cost, expected) -> None:
    assert weighted_average_cost(stock, cost, quantity, unit_cost) == expected


def test_weighted_average_of_nothing_falls_back_to_the_new_price() -> None:
    assert weighted_average_cost(0, 100, 0, 70) == 70


@pytest.mark.django_db
def test_draft_receipt_does_not_touch_stock(admin) -> None:
    product = stocked_product(5)
    response = make_receipt(admin, [{"product": product.pk, "quantity": 10, "unit_cost": 1000}], invoice_number="INV-1", note="n")
    assert response.status_code == 201
    data = response.json()["data"]
    assert data["status"] == "draft" and data["number"].startswith("RC") and data["total"] == 10_000 and data["units"] == 10
    product.refresh_from_db()
    assert product.stock == 5 and StockMovement.objects.filter(kind="receipt").count() == 0


@pytest.mark.django_db
def test_confirming_adds_stock_ledger_entries_and_moves_the_average_cost(admin) -> None:
    product = stocked_product(10, cost_price=100)
    supplier = Supplier.objects.create(name="تأمین‌کننده الف")
    receipt_id = make_receipt(admin, [{"product": product.pk, "quantity": 10, "unit_cost": 200}], supplier=supplier.pk).json()["data"]["id"]
    response = admin.post(f"{BASE}receipts/{receipt_id}/confirm/")
    assert response.status_code == 200 and response.json()["message"] and response.json()["data"]["status"] == "confirmed"
    product.refresh_from_db()
    movement = StockMovement.objects.get(kind="receipt")
    assert product.stock == 20 and product.cost_price == 150
    assert movement.delta == 10 and movement.unit_cost == 200 and movement.note == "تأمین‌کننده الف" and movement.reference.startswith("RC")
    receipt = StockReceipt.objects.get(pk=receipt_id)
    assert receipt.status == ReceiptStatus.CONFIRMED and receipt.confirmed_at is not None


@pytest.mark.django_db
def test_color_lines_book_into_the_right_color_and_total(admin) -> None:
    product, variants = stocked_variants(سفید=2, مشکی=2)
    receipt_id = make_receipt(admin, [
        {"product": product.pk, "variant": variants["سفید"].pk, "quantity": 5, "unit_cost": 10},
        {"product": product.pk, "variant": variants["مشکی"].pk, "quantity": 1, "unit_cost": 30},
    ]).json()["data"]["id"]
    admin.post(f"{BASE}receipts/{receipt_id}/confirm/")
    product.refresh_from_db()
    variants["سفید"].refresh_from_db()
    assert variants["سفید"].stock == 7 and product.stock == 10


@pytest.mark.django_db
def test_confirming_twice_is_refused_and_books_once(admin) -> None:
    product = stocked_product(0)
    receipt_id = make_receipt(admin, [{"product": product.pk, "quantity": 4, "unit_cost": 10}]).json()["data"]["id"]
    assert admin.post(f"{BASE}receipts/{receipt_id}/confirm/").status_code == 200
    again = admin.post(f"{BASE}receipts/{receipt_id}/confirm/")
    assert again.status_code == 400 and again.json()["message"]
    assert Product.objects.get(pk=product.pk).stock == 4 and StockMovement.objects.filter(kind="receipt").count() == 1


@pytest.mark.django_db
def test_confirmed_receipts_are_frozen(admin) -> None:
    product = stocked_product(0)
    receipt_id = make_receipt(admin, [{"product": product.pk, "quantity": 4, "unit_cost": 10}]).json()["data"]["id"]
    admin.post(f"{BASE}receipts/{receipt_id}/confirm/")
    assert admin.patch(f"{BASE}receipts/{receipt_id}/", {"note": "x"}, format="json").status_code == 400
    assert admin.delete(f"{BASE}receipts/{receipt_id}/").status_code == 400
    assert StockReceipt.objects.filter(pk=receipt_id).exists()


@pytest.mark.django_db
def test_draft_can_be_edited_and_deleted(admin) -> None:
    a, b = stocked_product(0), stocked_product(0)
    receipt_id = make_receipt(admin, [{"product": a.pk, "quantity": 1, "unit_cost": 5}]).json()["data"]["id"]
    edited = admin.patch(f"{BASE}receipts/{receipt_id}/", {"note": "تغییر", "lines": [{"product": b.pk, "quantity": 3, "unit_cost": 7}]}, format="json")
    assert edited.status_code == 200
    data = edited.json()["data"]
    assert data["note"] == "تغییر" and [line["product"] for line in data["lines"]] == [b.pk] and data["total"] == 21
    assert admin.delete(f"{BASE}receipts/{receipt_id}/").status_code == 200
    assert not StockReceipt.objects.exists()


@pytest.mark.django_db
def test_header_only_patch_keeps_lines(admin) -> None:
    product = stocked_product(0)
    receipt_id = make_receipt(admin, [{"product": product.pk, "quantity": 2, "unit_cost": 5}]).json()["data"]["id"]
    admin.patch(f"{BASE}receipts/{receipt_id}/", {"invoice_number": "A1"}, format="json")
    assert StockReceipt.objects.get(pk=receipt_id).lines.count() == 1


@pytest.mark.django_db
@pytest.mark.parametrize(
    "mutate",
    [
        lambda p, v: [],
        lambda p, v: [{"product": p, "quantity": 0, "unit_cost": 5}],
        lambda p, v: [{"product": p, "quantity": 1, "unit_cost": -1}],
        lambda p, v: [{"product": p, "quantity": 1, "unit_cost": 5}, {"product": p, "quantity": 2, "unit_cost": 5}],
        lambda p, v: [{"product": v[0], "quantity": 1, "unit_cost": 5}],
    ],
)
def test_invalid_receipts_are_rejected(admin, mutate) -> None:
    plain = stocked_product(0)
    colored, _ = stocked_variants(سفید=0)
    response = make_receipt(admin, mutate(plain.pk, (colored.pk,)))
    assert response.status_code == 400 and not StockReceipt.objects.exists()


@pytest.mark.django_db
def test_color_product_line_needs_a_color_and_it_must_belong(admin) -> None:
    colored, variants = stocked_variants(سفید=0)
    other, other_variants = stocked_variants(مشکی=0)
    missing = make_receipt(admin, [{"product": colored.pk, "quantity": 1, "unit_cost": 5}])
    wrong = make_receipt(admin, [{"product": colored.pk, "variant": other_variants["مشکی"].pk, "quantity": 1, "unit_cost": 5}])
    assert missing.status_code == 400 and wrong.status_code == 400
    assert make_receipt(admin, [{"product": colored.pk, "variant": variants["سفید"].pk, "quantity": 1, "unit_cost": 5}]).status_code == 201


@pytest.mark.django_db
def test_receipt_list_filters_and_search(admin) -> None:
    product = stocked_product(0)
    supplier = Supplier.objects.create(name="فروشنده ویژه")
    first = make_receipt(admin, [{"product": product.pk, "quantity": 1, "unit_cost": 5}], supplier=supplier.pk, invoice_number="ZZ-77").json()["data"]
    second = make_receipt(admin, [{"product": product.pk, "quantity": 1, "unit_cost": 5}]).json()["data"]
    admin.post(f"{BASE}receipts/{second['id']}/confirm/")
    ids = lambda params: {r["id"] for r in admin.get(f"{BASE}receipts/", params).json()["data"]["results"]}  # noqa: E731
    assert ids({"status": "draft"}) == {first["id"]} and ids({"status": "confirmed"}) == {second["id"]}
    assert ids({"search": "ZZ-77"}) == {first["id"]} and ids({"search": "ویژه"}) == {first["id"]}
    assert ids({"supplier": supplier.pk}) == {first["id"]}


@pytest.mark.django_db
def test_overview_counts_draft_receipts(admin) -> None:
    product = stocked_product(0)
    make_receipt(admin, [{"product": product.pk, "quantity": 1, "unit_cost": 5}])
    assert admin.get(f"{BASE}stock/overview/").json()["data"]["draft_receipts"] == 1


@pytest.mark.django_db
def test_supplier_crud_and_protected_delete(admin) -> None:
    created = admin.post(f"{BASE}suppliers/", {"name": "الف", "phone": "021"}, format="json")
    assert created.status_code == 201
    supplier_id = created.json()["data"]["id"]
    assert admin.post(f"{BASE}suppliers/", {"name": "الف"}, format="json").status_code == 400
    assert admin.patch(f"{BASE}suppliers/{supplier_id}/", {"is_active": False}, format="json").json()["data"]["is_active"] is False
    product = stocked_product(0)
    make_receipt(admin, [{"product": product.pk, "quantity": 1, "unit_cost": 5}], supplier=supplier_id)
    blocked = admin.delete(f"{BASE}suppliers/{supplier_id}/")
    assert blocked.status_code == 400 and blocked.json()["message"] and Supplier.objects.filter(pk=supplier_id).exists()
    free = admin.post(f"{BASE}suppliers/", {"name": "ب"}, format="json").json()["data"]["id"]
    assert admin.delete(f"{BASE}suppliers/{free}/").status_code == 200


@pytest.mark.django_db
def test_purchasing_needs_its_own_permission() -> None:
    keeper = staff_with("inventory.stock.view", "inventory.stock.manage")
    assert keeper.get(f"{BASE}receipts/").status_code == 403
    assert keeper.get(f"{BASE}suppliers/").status_code == 403
    buyer = staff_with("inventory.purchase.manage")
    assert buyer.get(f"{BASE}receipts/").status_code == 200 and buyer.get(f"{BASE}suppliers/").status_code == 200


@pytest.mark.django_db
def test_receipt_of_a_pricier_color_does_not_inflate_the_base_cost(admin) -> None:
    from apps.catalog.models import ProductVariant

    product, variants = stocked_variants(سفید=0, مشکی=0)
    Product.objects.filter(pk=product.pk).update(cost_price=100)
    ProductVariant.objects.filter(pk=variants["مشکی"].pk).update(cost_delta=50)
    receipt_id = make_receipt(admin, [{"product": product.pk, "variant": variants["مشکی"].pk, "quantity": 2, "unit_cost": 150}]).json()["data"]["id"]
    admin.post(f"{BASE}receipts/{receipt_id}/confirm/")
    product.refresh_from_db()
    assert product.cost_price == 100
