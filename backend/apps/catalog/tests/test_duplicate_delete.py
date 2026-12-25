import pytest

from apps.accounts.models import User
from apps.alerts.models import ProductAlert
from apps.articles.models import Article
from apps.catalog.models import AttributeKind, Color, Product, ProductAttributeValue, ProductImage, ProductVariant
from apps.catalog.services.deletion import TRADE_LABELS
from apps.catalog.tests.factories import AttributeFactory, ProductFactory
from apps.inventory.models import InStoreSale, MovementKind, StockMovement, StockReceipt, StockReceiptLine, StockUnit
from apps.inventory.selectors.stock import stock_queryset
from apps.inventory.services.stock import change_stock
from apps.inventory.services.stocktake import apply_stocktake, start_stocktake
from apps.orders.models import Order, OrderItem

BASE = "/api/admin/catalog/products/"


@pytest.fixture
def full_product(db) -> Product:
    product = ProductFactory(title="قاب", slug="case", sku="C1", stock=7, sold_count=4, is_featured=True, option_title="مدل", meta_title="سئو")
    ProductImage.objects.create(product=product, image="products/a.webp")
    ProductAttributeValue.objects.create(product=product, attribute=AttributeFactory(kind=AttributeKind.TEXT), value_text="چرم")
    color = Color.objects.create(name="رنگ آزمایشی", hex_code="#112233")
    ProductVariant.objects.create(product=product, option_name="بزرگ", color=color, stock=7, price_delta=500)
    return product


def test_copy_has_everything_but_stock_and_sales(admin_client, full_product) -> None:
    response = admin_client.post(f"{BASE}{full_product.pk}/duplicate/")
    assert response.status_code == 201, response.json()
    data = response.json()["data"]
    assert (data["title"], data["slug"], data["sku"]) == ("قاب (کپی)", "case-copy", "C1-COPY")
    assert (data["is_active"], data["is_featured"], data["stock"], data["sold_count"]) == (False, False, 0, 0)
    assert data["price"] == full_product.price and data["cost_price"] == full_product.cost_price and data["meta_title"] == "سئو"
    assert data["images"][0]["image"].endswith("products/a.webp") and data["attribute_values"][0]["value_text"] == "چرم"
    assert [(v["option_name"], v["stock"], v["price_delta"]) for v in data["variants"]] == [("بزرگ", 0, 500)]
    assert not StockMovement.objects.filter(product_id=data["id"]).exists()
    full_product.refresh_from_db()
    assert full_product.stock == 7 and full_product.images.count() == full_product.variants.count() == 1


def test_copies_never_share_a_slug_or_sku(admin_client) -> None:
    product = ProductFactory(title="ت" * 200, slug="s" * 220, sku="K" * 60)
    first, second = (admin_client.post(f"{BASE}{product.pk}/duplicate/").json()["data"] for _ in range(2))
    assert first["slug"] != second["slug"] and first["sku"] != second["sku"]
    assert len(second["slug"]) == 220 and len(second["sku"]) == 60 and len(second["title"]) == 200


def _stock(product: Product) -> None:
    change_stock(product_id=product.pk, delta=1, kind=MovementKind.MANUAL_EDIT)


def _article(product: Product) -> None:
    Article.objects.create(title="م", slug="m").related_products.add(product)


def _alert(product: Product) -> None:
    ProductAlert.objects.create(product=product, user=User.objects.create_user(username="u", password="pw-123456"))


def _sale(product: Product) -> None:
    InStoreSale.objects.create(product=product, title=product.title, sku=product.sku, brand_name="", quantity=1, original_price=1, unit_price=1)


def _receipt(product: Product) -> None:
    StockReceiptLine.objects.create(receipt=StockReceipt.objects.create(number="R1"), product=product, quantity=1, unit_cost=1)


def _unit(product: Product) -> None:
    StockUnit.objects.create(product=product, serial="123456789012345", cost=1)


def _ids(client, query: str = "") -> list[int]:
    return [row["id"] for row in client.get(f"{BASE}{query}").json()["data"]["results"]]


@pytest.mark.django_db
@pytest.mark.parametrize("use", [_stock, _article, _alert])
def test_product_without_trades_is_soft_deleted_and_restored(admin_client, client, full_product, use) -> None:
    if use is _stock:
        full_product.variants.all().delete()
    use(full_product)
    detail = f"{BASE}{full_product.pk}/"
    response = admin_client.delete(detail)
    assert response.status_code == 200 and response.json()["message"]
    kept = Product.deleted_objects.get()
    assert kept.is_active and kept.images.count() == 1  # deleting is not deactivating, and nothing is lost
    assert _ids(admin_client) == [] and _ids(admin_client, "?deleted=true") == [full_product.pk]
    assert admin_client.get(detail).status_code == admin_client.delete(detail).status_code == 404
    assert client.get("/api/catalog/products/case/").status_code == 404
    assert not stock_queryset().exists()

    response = admin_client.post(f"{detail}restore/")
    assert response.status_code == 200 and response.json()["message"]
    assert _ids(admin_client) == [full_product.pk] and _ids(admin_client, "?deleted=true") == []
    assert client.get("/api/catalog/products/case/").status_code == 200
    assert admin_client.post(f"{detail}restore/").status_code == 404


@pytest.mark.django_db
@pytest.mark.parametrize(("use", "place"), [(_sale, "فروش حضوری"), (_receipt, "رسید خرید"), (_unit, "سریال‌های خریداری‌شده")])
def test_traded_product_is_kept_and_the_reason_named(admin_client, use, place) -> None:
    product = ProductFactory()
    use(product)
    response = admin_client.delete(f"{BASE}{product.pk}/")
    assert response.status_code == 400 and place in response.json()["message"]
    assert Product.objects.filter(pk=product.pk).exists()


def test_ordered_product_is_kept(admin_client) -> None:
    product = ProductFactory()
    order = Order.objects.create(number="O1", user=User.objects.create_user(username="u", password="pw-123456"), items_total=1, total=1)
    OrderItem.objects.create(order=order, product=product, title="x", sku="x", brand_name="", quantity=1, original_price=1, unit_price=1)
    response = admin_client.delete(f"{BASE}{product.pk}/")
    assert response.status_code == 400 and "سفارش‌ها" in response.json()["message"]


def test_every_relation_to_products_is_classified() -> None:
    """A new model that points at products must be added to TRADE_LABELS or, when it is no purchase or sale, here."""
    harmless = {
        "catalog.productimage", "catalog.productattributevalue", "catalog.productvariant", "inventory.stockmovement", "inventory.stocktakeline",
        "cart.cartitem", "articles.article", "qa.question", "alerts.productalert", "buyerphotos.photosubmission", "reviews.review",
    }
    models = {field.related_model for field in Product._meta.get_fields(include_hidden=True) if field.is_relation and field.auto_created and not field.concrete}
    assert {model._meta.label_lower for model in models if not model._meta.auto_created} == harmless | set(TRADE_LABELS)


def test_deleted_product_keeps_its_slug_sku_and_category(admin_client) -> None:
    deleted, other = ProductFactory(slug="gone", sku="GONE"), ProductFactory()
    admin_client.delete(f"{BASE}{deleted.pk}/")
    response = admin_client.patch(f"{BASE}{other.pk}/", {"slug": "gone", "sku": "GONE"}, content_type="application/json")
    assert response.status_code == 400 and set(response.json()["errors"]) == {"slug", "sku"}
    response = admin_client.delete(f"/api/admin/catalog/categories/{deleted.category_id}/")
    assert response.status_code == 400 and "حذف‌شده" in response.json()["message"]


def test_open_stocktake_skips_a_product_deleted_meanwhile(admin_client) -> None:
    product = ProductFactory(stock=3)
    stocktake = start_stocktake()
    stocktake.lines.update(counted=5)
    admin_client.delete(f"{BASE}{product.pk}/")
    apply_stocktake(stocktake, None)
    assert Product.deleted_objects.get().stock == 3


@pytest.mark.django_db
def test_copy_delete_and_restore_need_the_manage_permission(client) -> None:
    product = ProductFactory()
    assert client.post(f"{BASE}{product.pk}/duplicate/").status_code in (401, 403)
    assert client.delete(f"{BASE}{product.pk}/").status_code in (401, 403)
    assert client.post(f"{BASE}{product.pk}/restore/").status_code in (401, 403)
