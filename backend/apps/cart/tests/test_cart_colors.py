import pytest
from rest_framework.test import APIClient

from apps.catalog.models import Color, Product, ProductVariant
from apps.catalog.services.variant import recompute_stock
from apps.catalog.tests.factories import ProductFactory
from apps.orders.models import Order, OrderStatus
from apps.orders.tests.conftest import *  # noqa: F401,F403
from apps.payments.models import Payment
from apps.payments.services.payment import callback_url


@pytest.fixture
def colored(db):
    product = ProductFactory(price=100_000, discount_percent=0, cost_price=50_000, stock=0, weight_grams=500)
    red = ProductVariant.objects.create(product=product, color=Color.objects.get(name="قرمز"), stock=3)
    blue = ProductVariant.objects.create(product=product, color=Color.objects.get(name="آبی"), stock=5)
    recompute_stock(product)
    return product, red, blue


def add(api, product, variant, quantity=1):
    return api.post("/api/cart/items/", {"product_id": product.pk, "variant_id": variant.pk if variant else None, "quantity": quantity}, format="json")


@pytest.mark.django_db
def test_color_is_required_for_colored_products(api, colored) -> None:
    product, red, _ = colored
    response = add(api, product, None)
    assert response.status_code == 400 and response.json()["message"]


@pytest.mark.django_db
def test_variant_of_another_product_or_on_plain_product_is_rejected(api, colored, product) -> None:
    _, red, _ = colored
    assert add(api, ProductFactory(stock=5), red).status_code == 404
    assert add(api, product, red).status_code == 404


@pytest.mark.django_db
def test_lines_are_per_color_and_limited_by_that_colors_stock(api, colored) -> None:
    product, red, blue = colored
    add(api, product, red, 3)
    add(api, product, blue, 2)
    cart = api.get("/api/cart/").json()["data"]
    assert len(cart["items"]) == 2 and cart["items_count"] == 5
    assert {line["variant"]["name"] for line in cart["items"]} == {"قرمز", "آبی"}
    over = add(api, product, red, 1)
    assert over.status_code == 400 and over.json()["message"]
    assert next(l for l in cart["items"] if l["variant_id"] == red.pk)["max_quantity"] == 3


@pytest.mark.django_db
def test_update_and_remove_target_the_right_line(api, colored) -> None:
    product, red, blue = colored
    add(api, product, red, 1)
    add(api, product, blue, 1)
    api.patch(f"/api/cart/items/{product.pk}/", {"variant_id": blue.pk, "quantity": 4}, format="json")
    items = {l["variant_id"]: l["quantity"] for l in api.get("/api/cart/").json()["data"]["items"]}
    assert items == {red.pk: 1, blue.pk: 4}
    api.delete(f"/api/cart/items/{product.pk}/?variant_id={red.pk}")
    assert [l["variant_id"] for l in api.get("/api/cart/").json()["data"]["items"]] == [blue.pk]


@pytest.mark.django_db
def test_guest_preview_and_merge_with_variants(api, colored) -> None:
    product, red, blue = colored
    ProductVariant.objects.filter(pk=blue.pk).update(stock=0)
    payload = {"items": [{"product_id": product.pk, "variant_id": red.pk, "quantity": 9}, {"product_id": product.pk, "variant_id": blue.pk, "quantity": 1}, {"product_id": product.pk, "quantity": 1}]}
    preview = APIClient().post("/api/cart/guest-preview/", payload, format="json").json()["data"]
    assert preview["items_count"] == 3
    merged = api.post("/api/cart/merge/", payload, format="json").json()["data"]
    assert [(l["variant_id"], l["quantity"]) for l in merged["items"]] == [(red.pk, 3)]


@pytest.mark.django_db
def test_checkout_reserves_color_stock_snapshots_color_and_restocks_on_failure(api, address, shipping, gateway, colored) -> None:
    product, red, blue = colored
    add(api, product, red, 2)
    add(api, product, blue, 1)
    data = api.post("/api/shop/checkout/", {"address_id": address.pk}, format="json").json()["data"]
    red.refresh_from_db(), blue.refresh_from_db(), product.refresh_from_db()
    assert (red.stock, blue.stock, product.stock) == (1, 4, 5)
    order = Order.objects.get(number=data["order_number"])
    assert {(i.color_name, i.color_hex) for i in order.items.all()} == {("قرمز", "#D32F2F"), ("آبی", "#1976D2")}

    api.get(f"{callback_url(Payment.objects.get(order=order))}?Status=NOK")
    order.refresh_from_db(), red.refresh_from_db(), blue.refresh_from_db(), product.refresh_from_db()
    assert order.status == OrderStatus.CANCELLED and (red.stock, blue.stock, product.stock) == (3, 5, 8)


@pytest.mark.django_db
def test_order_shows_color_to_customer_and_history_survives_variant_deletion(api, address, shipping, gateway, colored) -> None:
    product, red, _ = colored
    add(api, product, red, 1)
    number = api.post("/api/shop/checkout/", {"address_id": address.pk}, format="json").json()["data"]["order_number"]
    ProductVariant.objects.filter(pk=red.pk).delete()
    recompute_stock(product)
    item = api.get(f"/api/shop/orders/{number}/").json()["data"]["items"][0]
    assert item["color_name"] == "قرمز"
    assert Product.objects.get(pk=product.pk).stock == 5
