import pytest

from apps.cart.selectors.cart import build_cart_view
from apps.catalog.models import Color, Product, ProductVariant
from apps.catalog.selectors.products import variant_prices, with_pricing
from apps.catalog.tests.factories import ProductFactory
from apps.catalog.tests.test_variants import payload


def priced(product: Product) -> Product:
    return with_pricing(Product.objects.filter(pk=product.pk)).get()


@pytest.fixture
def grinder(db) -> tuple[Product, ProductVariant, ProductVariant]:
    product = ProductFactory(price=10_000_000, discount_percent=0, stock=0)
    white = ProductVariant.objects.create(product=product, color=Color.objects.get(name="سفید"), stock=3)
    black = ProductVariant.objects.create(product=product, color=Color.objects.get(name="مشکی"), stock=2, price_delta=5_000_000)
    return product, white, black


@pytest.mark.django_db
def test_color_without_delta_uses_the_product_price(grinder) -> None:
    product, white, black = grinder
    assert variant_prices(priced(product), white) == (10_000_000, 10_000_000)
    assert variant_prices(priced(product), black) == (15_000_000, 15_000_000)
    assert variant_prices(priced(product), None) == (10_000_000, 10_000_000)


@pytest.mark.django_db
def test_active_discount_applies_on_top_of_the_shifted_price(grinder) -> None:
    product, _, black = grinder
    Product.objects.filter(pk=product.pk).update(discount_percent=10)
    assert variant_prices(priced(product), black) == (15_000_000, 13_500_000)


@pytest.mark.django_db
def test_negative_delta_never_goes_below_zero(grinder) -> None:
    product, white, _ = grinder
    ProductVariant.objects.filter(pk=white.pk).update(price_delta=-99_000_000)
    white.refresh_from_db()
    assert variant_prices(priced(product), white) == (0, 0)


@pytest.mark.django_db
def test_cart_prices_each_color_by_its_own_price(grinder) -> None:
    product, white, black = grinder
    view = build_cart_view([(product.pk, white.pk, 1), (product.pk, black.pk, 2)])
    unit = {line["variant_id"]: line["unit_price"] for line in view["items"]}
    assert unit == {white.pk: 10_000_000, black.pk: 15_000_000}
    assert view["items_total"] == 10_000_000 + 2 * 15_000_000


@pytest.mark.django_db
def test_public_detail_exposes_a_price_per_color(client, grinder) -> None:
    product, white, black = grinder
    body = client.get(f"/api/catalog/products/{product.slug}/").json()["data"]
    by_name = {v["name"]: v for v in body["variants"]}
    assert by_name["سفید"]["final_price"] == 10_000_000 and by_name["مشکی"]["final_price"] == 15_000_000
    assert body["final_price"] == 10_000_000


@pytest.mark.django_db
def test_admin_saves_and_updates_the_price_delta(admin_client) -> None:
    white, black = Color.objects.get(name="سفید"), Color.objects.get(name="مشکی")
    created = admin_client.post("/api/admin/catalog/products/", payload(variants=[{"color": white.pk, "stock": 1}, {"color": black.pk, "stock": 1, "price_delta": 500_000}]), format="json")
    assert created.status_code == 201, created.json()
    data = created.json()["data"]
    assert [v["price_delta"] for v in data["variants"]] == [0, 500_000]
    updated = admin_client.patch(f"/api/admin/catalog/products/{data['id']}/", {"variants": [{"color": white.pk, "stock": 1}, {"color": black.pk, "stock": 1}]}, format="json")
    assert [v["price_delta"] for v in updated.json()["data"]["variants"]] == [0, 0]


@pytest.mark.django_db
def test_list_card_shows_the_lowest_color_price_and_flags_a_range(client, grinder) -> None:
    product, white, black = grinder
    card = next(p for p in client.get("/api/catalog/products/").json()["data"]["results"] if p["id"] == product.pk)
    assert card["price_varies"] is True and card["min_final_price"] == 10_000_000 and card["final_price"] == 10_000_000
    ProductVariant.objects.filter(pk=white.pk).update(stock=0)  # only the pricier black is left
    card = next(p for p in client.get("/api/catalog/products/").json()["data"]["results"] if p["id"] == product.pk)
    assert card["price_varies"] is False and card["min_final_price"] == 15_000_000


@pytest.mark.django_db
def test_cart_line_exposes_the_colors_original_price(grinder) -> None:
    product, _, black = grinder
    line = build_cart_view([(product.pk, black.pk, 1)])["items"][0]
    assert line["unit_original_price"] == 15_000_000


@pytest.mark.django_db
def test_cost_follows_the_color_in_variant_cost_and_stays_out_of_public_data(client, grinder) -> None:
    from apps.catalog.selectors.products import variant_cost

    product, white, black = grinder
    Product.objects.filter(pk=product.pk).update(cost_price=6_000_000)
    ProductVariant.objects.filter(pk=black.pk).update(cost_delta=2_000_000)
    black.refresh_from_db()
    assert variant_cost(Product.objects.get(pk=product.pk), white) == 6_000_000
    assert variant_cost(Product.objects.get(pk=product.pk), black) == 8_000_000
    body = client.get(f"/api/catalog/products/{product.slug}/").json()["data"]
    assert "cost_delta" not in str(body) and "cost_price" not in str(body)


@pytest.mark.django_db
def test_editing_the_base_price_moves_every_color_with_it(admin_client, grinder) -> None:
    product, white, black = grinder
    response = admin_client.patch(f"/api/admin/catalog/products/{product.pk}/", {"price": 12_000_000}, format="json")
    assert response.status_code == 200, response.json()
    assert variant_prices(priced(product), white)[1] == 12_000_000 and variant_prices(priced(product), black)[1] == 17_000_000


@pytest.mark.django_db
def test_a_base_price_that_would_make_a_color_negative_is_refused(admin_client, grinder) -> None:
    product, white, black = grinder
    ProductVariant.objects.filter(pk=white.pk).update(price_delta=-4_000_000, cost_delta=-2_000_000)
    response = admin_client.patch(f"/api/admin/catalog/products/{product.pk}/", {"price": 3_000_000}, format="json")
    assert response.status_code == 400 and "price" in response.json()["errors"]
    refused_cost = admin_client.patch(f"/api/admin/catalog/products/{product.pk}/", {"cost_price": 1_000_000}, format="json")
    assert refused_cost.status_code == 400 and "cost_price" in refused_cost.json()["errors"]
    product.refresh_from_db()
    assert product.price == 10_000_000
    assert admin_client.patch(f"/api/admin/catalog/products/{product.pk}/", {"price": 4_000_000}, format="json").status_code == 200
