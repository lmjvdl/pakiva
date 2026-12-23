import pytest

from apps.catalog.models import Color, Product
from apps.catalog.tests.factories import BrandFactory, CategoryFactory, OwnerFactory
from apps.inventory.models import MovementKind, StockMovement
from apps.inventory.services.stock import change_stock
from apps.inventory.tests.conftest import stocked_product

URL = "/api/admin/catalog/products/"


def payload(**extra) -> dict:
    return {
        "title": "یخچال", "slug": "fridge", "sku": "F-1", "brand": BrandFactory().pk, "category": CategoryFactory().pk,
        "owner": OwnerFactory().pk, "price": 1_000_000, "length_cm": 30, "width_cm": 20, "height_cm": 10, **extra,
    }


def movements(product: Product) -> list[tuple[str, int]]:
    return [(m.kind, m.delta) for m in StockMovement.objects.filter(product=product).order_by("id")]


@pytest.mark.django_db
def test_creating_a_product_books_opening_stock(admin) -> None:
    response = admin.post(URL, payload(stock=12), format="json")
    assert response.status_code == 201
    product = Product.objects.get(sku="F-1")
    assert product.stock == 12 and movements(product) == [("initial", 12)]
    assert StockMovement.objects.get().actor is not None


@pytest.mark.django_db
def test_creating_with_zero_stock_books_nothing(admin) -> None:
    admin.post(URL, payload(stock=0), format="json")
    assert not StockMovement.objects.exists()


@pytest.mark.django_db
def test_editing_stock_in_the_form_is_a_manual_edit(admin) -> None:
    product = stocked_product(10)
    admin.patch(f"{URL}{product.pk}/", {"stock": 4}, format="json")
    product.refresh_from_db()
    assert product.stock == 4 and movements(product)[-1] == ("manual_edit", -6)


@pytest.mark.django_db
def test_resaving_without_changing_stock_books_nothing(admin) -> None:
    product = stocked_product(10)
    admin.patch(f"{URL}{product.pk}/", {"title": "نام جدید", "stock": 10}, format="json")
    assert movements(product) == [("initial", 10)]


@pytest.mark.django_db
def test_a_stale_form_cannot_overwrite_units_sold_in_the_meantime(admin) -> None:
    product = stocked_product(10)
    change_stock(product_id=product.pk, delta=-3, kind=MovementKind.ORDER_RESERVE)
    admin.patch(f"{URL}{product.pk}/", {"title": "فقط نام"}, format="json")
    product.refresh_from_db()
    assert product.stock == 7 and product.title == "فقط نام"


@pytest.mark.django_db
def test_color_stock_edits_go_through_the_ledger(admin) -> None:
    white, black = Color.objects.get(name="سفید"), Color.objects.get(name="مشکی")
    created = admin.post(URL, payload(variants=[{"color": white.pk, "stock": 5}, {"color": black.pk, "stock": 2}]), format="json")
    product = Product.objects.get(pk=created.json()["data"]["id"])
    assert product.stock == 7 and sorted(movements(product)) == [("initial", 2), ("initial", 5)]
    admin.patch(f"{URL}{product.pk}/", {"variants": [{"color": white.pk, "stock": 3}]}, format="json")
    product.refresh_from_db()
    assert product.stock == 3
    assert sorted(m.delta for m in StockMovement.objects.filter(product=product, kind="manual_edit")) == [-2, -2]
    assert StockMovement.objects.filter(product=product, note="حذف تنوع یا رنگ").exists()


@pytest.mark.django_db
def test_product_stock_field_is_ignored_when_it_has_colors(admin) -> None:
    white = Color.objects.get(name="سفید")
    created = admin.post(URL, payload(stock=99, variants=[{"color": white.pk, "stock": 4}]), format="json")
    assert Product.objects.get(pk=created.json()["data"]["id"]).stock == 4
