import pytest

from apps.catalog.models import Product
from apps.catalog.tests.factories import BrandFactory, CategoryFactory
from apps.inventory.models import MovementKind, StockMovement, Stocktake, StocktakeStatus
from apps.inventory.services.stock import change_stock
from apps.inventory.tests.conftest import stocked_product, stocked_variants
from apps.inventory.tests.test_stock_api import staff_with

BASE = "/api/admin/inventory/stocktakes/"


def start(admin, **body) -> dict:
    response = admin.post(BASE, body, format="json")
    assert response.status_code == 201, response.json()
    return response.json()["data"]


def line_for(data: dict, title: str, color: str = "") -> dict:
    return next(line for line in data["lines"] if line["product_title"] == title and line["color_name"] == color)


def count(admin, stocktake_id: int, **by_line: int | None):
    return admin.post(f"{BASE}{stocktake_id}/counts/", {"counts": [{"line": int(k[1:]), "counted": v} for k, v in by_line.items()]}, format="json")


@pytest.mark.django_db
def test_start_freezes_expected_stock_per_unit(admin) -> None:
    stocked_product(7, title="ساده")
    stocked_variants(سفید=3, مشکی=4)
    data = start(admin, title="انبارگردانی پاییز")
    assert data["number"].startswith("ST") and data["status"] == "open" and data["lines_total"] == 3 and data["lines_counted"] == 0
    assert line_for(data, "ساده")["expected"] == 7 and line_for(data, "ساده")["counted"] is None


@pytest.mark.django_db
def test_color_products_are_counted_per_color(admin) -> None:
    product, _ = stocked_variants(سفید=3, مشکی=4)
    data = start(admin)
    colors = {line["color_name"]: line["expected"] for line in data["lines"] if line["product"] == product.pk}
    assert colors == {"سفید": 3, "مشکی": 4}


@pytest.mark.django_db
def test_scope_by_category_includes_subcategories_and_brand(admin) -> None:
    parent = CategoryFactory()
    child = CategoryFactory(parent=parent)
    from apps.catalog.services.category import refresh_category_path

    refresh_category_path(child)
    brand = BrandFactory()
    inside = stocked_product(1, title="داخل", category=child, brand=brand)
    stocked_product(1, title="بیرون")
    stocked_product(1, title="برند دیگر", category=child)
    titles = {line["product_title"] for line in start(admin, category=parent.pk)["lines"]}
    assert titles == {"داخل", "برند دیگر"}
    assert [line["product"] for line in start(admin, category=parent.pk, brand=brand.pk)["lines"]] == [inside.pk]


@pytest.mark.django_db
def test_empty_scope_is_refused(admin) -> None:
    response = admin.post(BASE, {}, format="json")
    assert response.status_code == 400 and response.json()["message"] and not Stocktake.objects.exists()


@pytest.mark.django_db
def test_saving_counts_updates_progress_and_can_clear(admin) -> None:
    stocked_product(5, title="الف")
    stocked_product(5, title="ب")
    data = start(admin)
    a, b = line_for(data, "الف"), line_for(data, "ب")
    saved = count(admin, data["id"], **{f"l{a['id']}": 4, f"l{b['id']}": 5}).json()["data"]
    assert saved["lines_counted"] == 2 and saved["lines_different"] == 1
    assert line_for(saved, "الف")["difference"] == -1 and line_for(saved, "ب")["difference"] == 0
    cleared = count(admin, data["id"], **{f"l{a['id']}": None}).json()["data"]
    assert cleared["lines_counted"] == 1 and line_for(cleared, "الف")["difference"] is None


@pytest.mark.django_db
def test_counts_reject_foreign_lines_and_bad_numbers(admin) -> None:
    stocked_product(5)
    first, second = start(admin), start(admin)
    foreign = second["lines"][0]["id"]
    assert count(admin, first["id"], **{f"l{foreign}": 1}).status_code == 400
    own = first["lines"][0]["id"]
    assert count(admin, first["id"], **{f"l{own}": -1}).status_code == 400
    assert admin.post(f"{BASE}{first['id']}/counts/", {"counts": []}, format="json").status_code == 400
    dup = {"counts": [{"line": own, "counted": 1}, {"line": own, "counted": 2}]}
    assert admin.post(f"{BASE}{first['id']}/counts/", dup, format="json").status_code == 400


@pytest.mark.django_db
def test_apply_books_only_the_differences(admin) -> None:
    short, over, same, skipped = (stocked_product(10, title=t) for t in ("کم", "زیاد", "برابر", "نشمرده"))
    data = start(admin)
    count(admin, data["id"], **{
        f"l{line_for(data, 'کم')['id']}": 7, f"l{line_for(data, 'زیاد')['id']}": 12, f"l{line_for(data, 'برابر')['id']}": 10,
    })
    response = admin.post(f"{BASE}{data['id']}/apply/")
    assert response.status_code == 200 and response.json()["message"] and response.json()["data"]["status"] == "applied"
    for product, expected in ((short, 7), (over, 12), (same, 10), (skipped, 10)):
        assert Product.objects.get(pk=product.pk).stock == expected
    booked = StockMovement.objects.filter(kind=MovementKind.STOCKTAKE)
    assert sorted(m.delta for m in booked) == [-3, 2] and {m.reference for m in booked} == {data["number"]}
    assert Stocktake.objects.get(pk=data["id"]).applied_at is not None


@pytest.mark.django_db
def test_sales_during_counting_are_kept(admin) -> None:
    product = stocked_product(10)
    data = start(admin)
    change_stock(product_id=product.pk, delta=-4, kind=MovementKind.ORDER_RESERVE)  # sold while counting: 6 left
    count(admin, data["id"], **{f"l{data['lines'][0]['id']}": 9})  # shelf was one short of the frozen 10
    admin.post(f"{BASE}{data['id']}/apply/")
    assert Product.objects.get(pk=product.pk).stock == 5


@pytest.mark.django_db
def test_apply_never_drives_stock_negative(admin) -> None:
    product = stocked_product(10)
    data = start(admin)
    change_stock(product_id=product.pk, delta=-9, kind=MovementKind.ORDER_RESERVE)
    count(admin, data["id"], **{f"l{data['lines'][0]['id']}": 0})  # frozen 10, counted 0 -> -10, only 1 left
    admin.post(f"{BASE}{data['id']}/apply/")
    assert Product.objects.get(pk=product.pk).stock == 0


@pytest.mark.django_db
def test_apply_color_differences(admin) -> None:
    product, variants = stocked_variants(سفید=5, مشکی=5)
    data = start(admin)
    count(admin, data["id"], **{f"l{line_for(data, product.title, 'سفید')['id']}": 2})
    admin.post(f"{BASE}{data['id']}/apply/")
    product.refresh_from_db()
    variants["سفید"].refresh_from_db()
    assert variants["سفید"].stock == 2 and product.stock == 7


@pytest.mark.django_db
def test_closed_sessions_cannot_change(admin) -> None:
    stocked_product(5)
    applied = start(admin)
    admin.post(f"{BASE}{applied['id']}/apply/")
    cancelled = start(admin)
    admin.post(f"{BASE}{cancelled['id']}/cancel/")
    line = applied["lines"][0]["id"]
    for closed in (applied, cancelled):
        assert count(admin, closed["id"], **{f"l{closed['lines'][0]['id']}": 1}).status_code == 400
        assert admin.post(f"{BASE}{closed['id']}/apply/").status_code == 400
        assert admin.post(f"{BASE}{closed['id']}/cancel/").status_code == 400
    assert line and Stocktake.objects.get(pk=cancelled["id"]).status == StocktakeStatus.CANCELLED


@pytest.mark.django_db
def test_cancel_leaves_stock_untouched(admin) -> None:
    product = stocked_product(5)
    data = start(admin)
    count(admin, data["id"], **{f"l{data['lines'][0]['id']}": 1})
    assert admin.post(f"{BASE}{data['id']}/cancel/").json()["message"]
    assert Product.objects.get(pk=product.pk).stock == 5 and not StockMovement.objects.filter(kind="stocktake").exists()


@pytest.mark.django_db
def test_applying_twice_books_once(admin) -> None:
    stocked_product(5)
    data = start(admin)
    count(admin, data["id"], **{f"l{data['lines'][0]['id']}": 1})
    admin.post(f"{BASE}{data['id']}/apply/")
    assert admin.post(f"{BASE}{data['id']}/apply/").status_code == 400
    assert StockMovement.objects.filter(kind="stocktake").count() == 1


@pytest.mark.django_db
def test_deleted_product_lines_are_skipped_on_apply(admin) -> None:
    gone = stocked_product(5, title="حذف‌شده")
    stocked_product(5, title="باقی")
    data = start(admin)
    count(admin, data["id"], **{f"l{line_for(data, 'حذف‌شده')['id']}": 1, f"l{line_for(data, 'باقی')['id']}": 4})
    gone.delete()
    assert admin.post(f"{BASE}{data['id']}/apply/").status_code == 200
    assert StockMovement.objects.filter(kind="stocktake").count() == 1


@pytest.mark.django_db
def test_list_filter_and_overview_count_open_sessions(admin) -> None:
    stocked_product(5)
    open_one, done = start(admin), start(admin)
    admin.post(f"{BASE}{done['id']}/cancel/")
    listed = admin.get(BASE, {"status": "open"}).json()["data"]["results"]
    assert [row["id"] for row in listed] == [open_one["id"]] and "lines" not in listed[0]
    assert admin.get("/api/admin/inventory/stock/overview/").json()["data"]["open_stocktakes"] == 1


@pytest.mark.django_db
def test_permissions() -> None:
    stocked_product(5)
    viewer = staff_with("inventory.stock.view")
    assert viewer.get(BASE).status_code == 200
    assert viewer.post(BASE, {}, format="json").status_code == 403
    manager = staff_with("inventory.stock.manage")
    assert manager.post(BASE, {}, format="json").status_code == 201


@pytest.mark.django_db
def test_title_and_note_can_be_edited_in_any_status_without_touching_counts_or_stock(admin) -> None:
    product = stocked_product(5)
    data = start(admin, title="قدیمی")
    count(admin, data["id"], **{f"l{data['lines'][0]['id']}": 3})
    response = admin.patch(f"{BASE}{data['id']}/", {"title": "جدید", "note": "یادداشت", "status": "applied", "number": "X"}, format="json")
    body = response.json()
    assert response.status_code == 200 and body["message"] and body["data"]["title"] == "جدید" and body["data"]["note"] == "یادداشت"
    assert body["data"]["status"] == "open" and body["data"]["number"] == data["number"] and body["data"]["lines_counted"] == 1
    admin.post(f"{BASE}{data['id']}/apply/")
    assert admin.patch(f"{BASE}{data['id']}/", {"title": "بعد از اعمال"}, format="json").json()["data"]["title"] == "بعد از اعمال"
    assert Product.objects.get(pk=product.pk).stock == 3


@pytest.mark.django_db
def test_edit_validation_and_method_limits(admin) -> None:
    stocked_product(5)
    data = start(admin)
    assert admin.patch(f"{BASE}{data['id']}/", {"title": "x" * 151}, format="json").status_code == 400
    assert admin.put(f"{BASE}{data['id']}/", {"title": "x"}, format="json").status_code == 405
    assert admin.delete(f"{BASE}{data['id']}/").status_code == 405


@pytest.mark.django_db
def test_only_managers_can_edit() -> None:
    stocked_product(5)
    manager = staff_with("inventory.stock.manage")
    data = manager.post(BASE, {}, format="json").json()["data"]
    assert staff_with("inventory.stock.view").patch(f"{BASE}{data['id']}/", {"title": "x"}, format="json").status_code == 403
    assert manager.patch(f"{BASE}{data['id']}/", {"title": "x"}, format="json").status_code == 200
