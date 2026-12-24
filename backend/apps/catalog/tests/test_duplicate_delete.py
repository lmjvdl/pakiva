import pytest

from apps.alerts.models import ProductAlert
from apps.articles.models import Article
from apps.catalog.models import AttributeKind, Color, Product, ProductAttributeValue, ProductImage, ProductVariant
from apps.catalog.services.deletion import OWN_PARTS, USAGE_LABELS
from apps.catalog.tests.factories import AttributeFactory, ProductFactory
from apps.inventory.models import MovementKind, StockMovement
from apps.inventory.services.stock import change_stock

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


def test_unused_product_is_deleted_with_its_own_parts(admin_client, full_product) -> None:
    response = admin_client.delete(f"{BASE}{full_product.pk}/")
    assert response.status_code == 200 and response.json()["message"]
    assert not Product.objects.exists() and not ProductVariant.objects.exists() and not ProductImage.objects.exists()


def _stock(product: Product) -> None:
    change_stock(product_id=product.pk, delta=1, kind=MovementKind.MANUAL_EDIT)


def _article(product: Product) -> None:
    Article.objects.create(title="م", slug="m").related_products.add(product)


def _alert(product: Product) -> None:
    from apps.accounts.models import User

    ProductAlert.objects.create(product=product, user=User.objects.create_user(username="u", password="pw-123456"))


@pytest.mark.django_db
@pytest.mark.parametrize(("use", "place"), [(_stock, "گردش موجودی انبار"), (_article, "مقالات"), (_alert, "اطلاع‌رسانی به مشتریان")])
def test_used_product_is_kept_and_the_reason_named(admin_client, use, place) -> None:
    product = ProductFactory()
    use(product)
    response = admin_client.delete(f"{BASE}{product.pk}/")
    assert response.status_code == 400 and place in response.json()["message"]
    assert Product.objects.filter(pk=product.pk).exists()


def test_every_section_that_refers_to_products_has_a_name() -> None:
    models = {field.related_model for field in Product._meta.get_fields(include_hidden=True) if field.is_relation and field.auto_created and not field.concrete}
    named = {model._meta.label_lower for model in models if model not in OWN_PARTS and not model._meta.auto_created}
    assert named == set(USAGE_LABELS)


@pytest.mark.django_db
def test_copy_and_delete_need_the_manage_permission(client) -> None:
    product = ProductFactory()
    assert client.post(f"{BASE}{product.pk}/duplicate/").status_code in (401, 403)
    assert client.delete(f"{BASE}{product.pk}/").status_code in (401, 403)
