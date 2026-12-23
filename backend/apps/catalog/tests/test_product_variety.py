"""Products divided by variety (e.g. the size of a pot), by color, or by both."""
import pytest
from rest_framework.test import APIClient

from apps.accounting.models import JournalEntry
from apps.accounts.models import User
from apps.cart.models import Cart, CartItem
from apps.catalog.models import Color, Product, ProductVariant
from apps.common import messages
from apps.inventory.models import InStoreSale, MovementKind, StockMovement, StockReceipt, StockReceiptLine
from apps.inventory.services.audit import find_mismatches
from apps.inventory.services.in_store_sale import record_in_store_sale, undo_in_store_sale
from apps.inventory.services.stocktake import apply_stocktake, save_counts, start_stocktake
from apps.inventory.tests.conftest import stocked_product, stocked_variants

URL = "/api/admin/catalog/products/"


@pytest.fixture
def colors(db) -> dict[str, Color]:
    return {key: Color.objects.create(name=name, hex_code=code) for key, name, code in (("blue", "آبی تست", "#0000FF"), ("red", "قرمز تست", "#FF0000"), ("purple", "بنفش تست", "#800080"))}


def rows_16_17(colors: dict[str, Color]) -> list[dict]:
    """The shop's own example: a pot in two sizes, each with its own colors."""
    return [
        {"option_name": "سایز ۱۶", "color": colors["blue"].pk, "stock": 3}, {"option_name": "سایز ۱۶", "color": colors["red"].pk, "stock": 4},
        {"option_name": "سایز ۱۶", "color": colors["purple"].pk, "stock": 3},
        {"option_name": "سایز ۱۷", "color": colors["blue"].pk, "stock": 5}, {"option_name": "سایز ۱۷", "color": colors["red"].pk, "stock": 5},
    ]


def save(client: APIClient, product: Product, rows: list[dict], status: int = 200, **extra) -> dict:
    response = client.patch(f"{URL}{product.pk}/", {"variants": rows, **extra}, format="json")
    assert response.status_code == status, response.json()
    return response.json()


def kinds(product: Product) -> set[str]:
    return set(StockMovement.objects.filter(product=product).values_list("kind", flat=True))


@pytest.mark.django_db
def test_splitting_plain_stock_by_variety_and_color_keeps_the_books(admin_client, colors, django_capture_on_commit_callbacks) -> None:
    product = stocked_product(20, cost_price=1000)
    entries = JournalEntry.objects.count()
    data = save(admin_client, product, rows_16_17(colors), option_title="سایز")["data"]
    assert data["stock"] == 20 and data["option_title"] == "سایز"
    assert data["variants"][0]["variant_label"] == "سایز ۱۶ · آبی تست"
    assert kinds(product) == {MovementKind.INITIAL, MovementKind.RECLASSIFY}
    assert JournalEntry.objects.count() == entries and find_mismatches() == []


@pytest.mark.django_db
def test_split_with_more_or_less_than_the_current_stock_books_only_the_difference(admin_client) -> None:
    less, more = stocked_product(10), stocked_product(10)
    save(admin_client, less, [{"option_name": "کوچک", "stock": 4}, {"option_name": "بزرگ", "stock": 3}])
    save(admin_client, more, [{"option_name": "کوچک", "stock": 8}, {"option_name": "بزرگ", "stock": 5}])
    assert [m.delta for m in StockMovement.objects.filter(product=less, kind=MovementKind.MANUAL_EDIT)] == [-3]
    assert [m.delta for m in StockMovement.objects.filter(product=more, kind=MovementKind.INITIAL, variant__isnull=False)] == [3]
    assert {p.pk: p.stock for p in Product.objects.all()} == {less.pk: 7, more.pk: 13} and find_mismatches() == []


@pytest.mark.django_db
def test_adding_varieties_to_a_colored_product_keeps_its_variants(admin_client) -> None:
    product, variants = stocked_variants(سفید=6, مشکی=4)
    white, black = variants["سفید"], variants["مشکی"]
    save(admin_client, product, [
        {"id": white.pk, "option_name": "سایز ۱۶", "color": white.color_id, "stock": 2}, {"id": black.pk, "option_name": "سایز ۱۶", "color": black.color_id, "stock": 4},
        {"option_name": "سایز ۱۷", "color": white.color_id, "stock": 4},
    ])
    white.refresh_from_db()
    product.refresh_from_db()
    assert white.option_name == "سایز ۱۶" and white.stock == 2 and product.stock == 10
    assert kinds(product) == {MovementKind.INITIAL, MovementKind.RECLASSIFY} and find_mismatches() == []


@pytest.mark.django_db
def test_swapping_two_names_does_not_clash(admin_client) -> None:
    product = stocked_product(0)
    first, second = save(admin_client, product, [{"option_name": "الف", "stock": 1}, {"option_name": "ب", "stock": 2}])["data"]["variants"]
    saved = save(admin_client, product, [{"id": first["id"], "option_name": "ب", "stock": 1}, {"id": second["id"], "option_name": "الف", "stock": 2}])
    assert [(v["option_name"], v["stock"]) for v in saved["data"]["variants"]] == [("ب", 1), ("الف", 2)] and find_mismatches() == []


@pytest.mark.django_db
def test_an_id_of_another_product_is_ignored(admin_client) -> None:
    other, variants = stocked_variants(سفید=6)
    product = stocked_product(0)
    save(admin_client, product, [{"id": variants["سفید"].pk, "option_name": "الف", "stock": 1}])
    variants["سفید"].refresh_from_db()
    assert variants["سفید"].product_id == other.pk and variants["سفید"].stock == 6


@pytest.mark.django_db
def test_invalid_rows_are_rejected(admin_client, colors) -> None:
    product, red = stocked_product(5), colors["red"].pk
    for rows in (
        [{"option_name": " ", "stock": 1}],
        [{"option_name": "الف", "stock": 1}, {"option_name": " الف ", "stock": 1}],
        [{"option_name": "الف", "color": red, "stock": 1}, {"option_name": "ب", "stock": 1}],
        [{"option_name": "الف", "color": red, "stock": 1}, {"color": red, "stock": 1}],
    ):
        save(admin_client, product, rows, status=400)
    product.refresh_from_db()
    assert product.stock == 5 and not product.variants.exists()


@pytest.mark.django_db
def test_a_variant_on_a_receipt_cannot_be_removed(admin_client) -> None:
    product, variants = stocked_variants(سفید=6, مشکی=4)
    StockReceiptLine.objects.create(receipt=StockReceipt.objects.create(number="RC1"), product=product, variant=variants["سفید"], quantity=1, unit_cost=1)
    body = save(admin_client, product, [{"color": variants["مشکی"].color_id, "stock": 4}], status=400)
    variants["سفید"].refresh_from_db()
    assert body["message"] == messages.VARIANT_IN_RECEIPT.format(name="سفید") and variants["سفید"].stock == 6


@pytest.mark.django_db
def test_storefront_lists_varieties_and_colors_once_and_finds_them(admin_client, colors) -> None:
    product = stocked_product(0, title="قابلمه گرانیتی")
    save(admin_client, product, rows_16_17(colors), option_title="سایز")
    card = APIClient().get("/api/catalog/products/", {"search": "سایز ۱۷"}).json()["data"]["results"]
    assert len(card) == 1 and card[0]["options"] == ["سایز ۱۶", "سایز ۱۷"] and len(card[0]["colors"]) == 3 and card[0]["has_variants"] is True
    detail = APIClient().get(f"/api/catalog/products/{product.slug}/").json()["data"]
    assert detail["option_title"] == "سایز" and detail["variants"][3]["option_name"] == "سایز ۱۷" and "cost_delta" not in detail["variants"][3]


@pytest.mark.django_db
def test_variety_without_color_in_store_front_and_cart(admin_client) -> None:
    product = stocked_product(0)
    variant = save(admin_client, product, [{"option_name": "۶ نفره", "stock": 2}])["data"]["variants"][0]
    detail = APIClient().get(f"/api/catalog/products/{product.slug}/").json()["data"]
    assert (detail["variants"][0]["name"], detail["variants"][0]["hex_code"], detail["colors"]) == ("", "", [])
    preview = APIClient().post("/api/cart/guest-preview/", {"items": [{"product_id": product.pk, "variant_id": variant["id"], "quantity": 5}]}, format="json").json()["data"]
    assert preview["items"][0]["variant"]["option_name"] == "۶ نفره" and preview["items"][0]["quantity"] == 2


@pytest.mark.django_db
def test_splitting_drops_cart_lines_that_can_no_longer_be_bought(admin_client) -> None:
    product = stocked_product(5)
    cart = Cart.objects.create(user=User.objects.create(username="09125550000", mobile="09125550000"))
    CartItem.objects.create(cart=cart, product=product, quantity=1)
    save(admin_client, product, [{"option_name": "الف", "stock": 5}])
    assert not cart.items.exists()


@pytest.mark.django_db
def test_counter_sale_undo_and_reports_carry_the_variety(admin_client, colors) -> None:
    product = stocked_product(20)
    variant = save(admin_client, product, rows_16_17(colors))["data"]["variants"][3]
    sale = record_in_store_sale(product_id=product.pk, variant_id=variant["id"], quantity=2)
    assert sale.variant_label == "سایز ۱۷ · آبی تست" and ProductVariant.objects.get(pk=variant["id"]).stock == 3
    report = admin_client.get("/api/admin/reports/variants/").json()["data"]
    row = report["table"]["rows"][0]
    assert (row["option_name"], row["color_name"], row["units"], report["summary"]["units"]) == ("سایز ۱۷", "آبی تست", 2, 2)
    undo_in_store_sale(sale, None)
    assert ProductVariant.objects.get(pk=variant["id"]).stock == 5


@pytest.mark.django_db
def test_sale_from_before_the_split_cannot_be_put_back(admin_client) -> None:
    product = stocked_product(5)
    sale = record_in_store_sale(product_id=product.pk, variant_id=None, quantity=1)
    save(admin_client, product, [{"option_name": "الف", "stock": 4}])
    response = admin_client.post(f"/api/admin/inventory/in-store-sales/{sale.pk}/undo/")
    assert response.status_code == 400 and InStoreSale.objects.get(pk=sale.pk).voided_at is None


@pytest.mark.django_db
def test_stocktake_counts_each_variety_and_skips_lines_from_before_a_split(admin_client) -> None:
    split_later, varied = stocked_product(5), stocked_product(0)
    save(admin_client, varied, [{"option_name": "الف", "stock": 3}, {"option_name": "ب", "stock": 2}])
    stocktake = start_stocktake()
    lines = {(line.product_id, line.variant_label): line.pk for line in stocktake.lines.all()}
    assert set(lines) == {(split_later.pk, ""), (varied.pk, "الف"), (varied.pk, "ب")}
    save(admin_client, split_later, [{"option_name": "ج", "stock": 5}])
    save_counts(stocktake, [{"line": lines[(split_later.pk, "")], "counted": 1}, {"line": lines[(varied.pk, "ب")], "counted": 4}])
    apply_stocktake(stocktake, None)
    assert Product.objects.get(pk=split_later.pk).stock == 5 and Product.objects.get(pk=varied.pk).stock == 7


@pytest.mark.django_db
def test_warehouse_search_finds_a_product_once_by_its_variety(admin_client, colors) -> None:
    product = stocked_product(0)
    save(admin_client, product, rows_16_17(colors))
    found = admin_client.get("/api/admin/inventory/stock/", {"search": "سایز 16"}).json()["data"]
    assert found["count"] == 1 and found["results"][0]["variants"][0]["variant_label"] == "سایز ۱۶ · آبی تست"
