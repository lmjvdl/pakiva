from datetime import timedelta

import pytest
from django.utils import timezone

from apps.catalog.models import AttributeKind, AttributeOption, ProductAttributeValue
from apps.catalog.tests.factories import AttributeFactory, BrandFactory, CategoryFactory, ProductFactory

URL = "/api/catalog/products/"


def results(response) -> list[dict]:
    return response.json()["data"]["results"]


@pytest.mark.django_db
def test_cost_price_never_public(client) -> None:
    product = ProductFactory()
    listing = results(client.get(URL))[0]
    detail = client.get(f"{URL}{product.slug}/").json()["data"]
    for payload in (listing, detail):
        assert "cost_price" not in payload and "unit_profit" not in payload


@pytest.mark.django_db
def test_final_price_with_discount_and_expiry(client) -> None:
    ProductFactory(slug="live", price=100_000, discount_percent=20)
    ProductFactory(slug="expired", price=100_000, discount_percent=50, discount_ends_at=timezone.now() - timedelta(days=1))
    data = {p["slug"]: p for p in results(client.get(URL))}
    assert data["live"]["final_price"] == 80_000 and data["live"]["has_discount"]
    assert data["expired"]["final_price"] == 100_000 and not data["expired"]["has_discount"]


@pytest.mark.django_db
def test_listing_exposes_discount_end_only_while_active(client) -> None:
    ProductFactory(slug="timed", price=100_000, discount_percent=20, discount_ends_at=timezone.now() + timedelta(hours=5))
    ProductFactory(slug="plain", price=100_000)
    data = {p["slug"]: p for p in results(client.get(URL))}
    assert data["timed"]["discount_ends_at"] is not None
    assert data["plain"]["discount_ends_at"] is None


@pytest.mark.django_db
def test_amazing_only_active_discounts_limited(client, settings) -> None:
    settings.AMAZING_OFFERS_LIMIT = 2
    for i in range(3):
        ProductFactory(discount_percent=10 + i)
    ProductFactory(discount_percent=0)
    data = client.get(URL + "amazing/").json()["data"]
    assert len(data) == 2 and data[0]["discount_percent"] >= data[1]["discount_percent"]


@pytest.mark.django_db
def test_best_sellers_ordered(client) -> None:
    ProductFactory(sold_count=5, slug="a")
    ProductFactory(sold_count=50, slug="b")
    ProductFactory(sold_count=0, slug="c")
    data = client.get(URL + "best-sellers/").json()["data"]
    assert [p["slug"] for p in data] == ["b", "a"]


@pytest.mark.django_db
def test_filter_by_category_includes_descendants_and_brand(client) -> None:
    root = CategoryFactory()
    child = CategoryFactory(parent=root)
    brand = BrandFactory()
    inside = ProductFactory(category=child, brand=brand)
    ProductFactory()
    assert [p["slug"] for p in results(client.get(URL, {"category": root.slug}))] == [inside.slug]
    assert len(results(client.get(URL, {"brand": brand.slug}))) == 1
    assert results(client.get(URL, {"category": "missing"})) == []


@pytest.mark.django_db
def test_price_range_uses_final_price(client) -> None:
    ProductFactory(slug="cheap", price=100_000, discount_percent=50)
    ProductFactory(slug="dear", price=100_000)
    slugs = [p["slug"] for p in results(client.get(URL, {"max_price": 60_000}))]
    assert slugs == ["cheap"]


@pytest.mark.django_db
def test_search_normalizes_persian_letters(client) -> None:
    ProductFactory(title="یخچال ساید")
    ProductFactory(title="فریزر")
    assert len(results(client.get(URL, {"search": "يخچال"}))) == 1


@pytest.mark.django_db
def test_dynamic_attribute_filters(client) -> None:
    color = AttributeFactory(slug="color", kind=AttributeKind.CHOICE)
    red = AttributeOption.objects.create(attribute=color, value="قرمز")
    volume = AttributeFactory(slug="volume", kind=AttributeKind.NUMBER)
    p1, p2 = ProductFactory(), ProductFactory()
    ProductAttributeValue.objects.create(product=p1, attribute=color, option=red)
    ProductAttributeValue.objects.create(product=p1, attribute=volume, value_number=200)
    ProductAttributeValue.objects.create(product=p2, attribute=volume, value_number=500)
    assert [p["slug"] for p in results(client.get(URL, {"attr.color": "قرمز"}))] == [p1.slug]
    assert [p["slug"] for p in results(client.get(URL, {"attr.volume.min": 300}))] == [p2.slug]
    assert results(client.get(URL, {"attr.nope": "x"})) == []


@pytest.mark.django_db
def test_pagination_and_ordering(client) -> None:
    for i in range(25):
        ProductFactory(price=1000 + i)
    body = client.get(URL, {"ordering": "final_price", "page_size": 10}).json()["data"]
    assert body["count"] == 25 and len(body["results"]) == 10
    prices = [p["final_price"] for p in body["results"]]
    assert prices == sorted(prices)


@pytest.mark.django_db
def test_inactive_hidden(client) -> None:
    ProductFactory(is_active=False)
    assert results(client.get(URL)) == []


@pytest.mark.django_db
def test_facets(client) -> None:
    cat = CategoryFactory()
    brand = BrandFactory()
    ProductFactory(category=cat, brand=brand, price=1000)
    data = client.get("/api/catalog/facets/", {"category": cat.slug}).json()["data"]
    assert data["brands"][0]["count"] == 1 and data["price"]["min"] == 1000


@pytest.mark.django_db
def test_special_shipping_needs_a_freight_method_and_is_public(admin_client, client) -> None:
    from apps.shipping.models import ShippingProvider, ShippingProviderKind

    product = ProductFactory()
    url = f"/api/admin/catalog/products/{product.pk}/"
    assert admin_client.patch(url, {"shipping_mode": "special"}, format="json").status_code == 400
    freight = ShippingProvider.objects.create(kind=ShippingProviderKind.FREIGHT, title="باربری", description="تماس بگیرید")
    assert admin_client.patch(url, {"shipping_mode": "special", "special_shipping_provider": freight.pk}, format="json").status_code == 200
    detail = client.get(f"{URL}{product.slug}/").json()["data"]
    assert detail["special_shipping"] == {"title": "باربری", "note": "تماس بگیرید", "needs_coordination": True}
    assert admin_client.patch(url, {"shipping_mode": "default"}, format="json").json()["data"]["special_shipping_provider"] is None


@pytest.mark.django_db
def test_tipax_modes_are_validated_and_public(admin_client, client) -> None:
    from apps.shipping.models import ShippingProvider, ShippingProviderKind

    product = ProductFactory()
    url = f"/api/admin/catalog/products/{product.pk}/"
    assert admin_client.patch(url, {"shipping_mode": "freight_tipax"}, format="json").status_code == 400
    freight = ShippingProvider.objects.create(kind=ShippingProviderKind.FREIGHT, title="باربری")
    assert admin_client.patch(url, {"shipping_mode": "freight_tipax", "special_shipping_provider": freight.pk}, format="json").status_code == 200
    assert client.get(f"{URL}{product.slug}/").json()["data"]["special_shipping"]["needs_coordination"] is True
    assert admin_client.patch(url, {"shipping_mode": "tipax"}, format="json").json()["data"]["special_shipping_provider"] is None
    tipax_only = client.get(f"{URL}{product.slug}/").json()["data"]["special_shipping"]
    assert tipax_only["title"] == "تیپاکس" and tipax_only["needs_coordination"] is False


@pytest.mark.django_db
@pytest.mark.parametrize(("ordering", "expected"), [
    ("final_price", ["in-cheap", "in-dear", "out-cheap", "out-dear"]),
    ("-final_price", ["in-dear", "in-cheap", "out-dear", "out-cheap"]),
])
def test_available_products_come_first_across_pages(client, ordering, expected) -> None:
    ProductFactory(slug="out-cheap", price=1_000, stock=0)
    ProductFactory(slug="in-cheap", price=2_000, stock=3)
    ProductFactory(slug="out-dear", price=9_000, stock=0)
    ProductFactory(slug="in-dear", price=8_000, stock=3)
    pages = [results(client.get(URL, {"ordering": ordering, "page_size": 2, "page": page})) for page in (1, 2)]
    assert [p["slug"] for page in pages for p in page] == expected


@pytest.mark.django_db
def test_default_order_and_best_sellers_put_available_products_first(client) -> None:
    ProductFactory(slug="in", stock=3, sold_count=1)
    ProductFactory(slug="out", stock=0, sold_count=90)
    assert [p["slug"] for p in results(client.get(URL))] == ["in", "out"]
    assert [p["slug"] for p in client.get(URL + "best-sellers/").json()["data"]] == ["in", "out"]


@pytest.mark.django_db
def test_product_without_a_brand_is_sold_like_any_other(client) -> None:
    product = ProductFactory(brand=None, slug="no-brand")
    listed = client.get("/api/catalog/products/").json()["data"]["results"]
    assert [item["slug"] for item in listed] == ["no-brand"] and listed[0]["brand"] is None
    assert client.get("/api/catalog/products/no-brand/").status_code == 200
    product.is_active = False
    product.save()
    assert client.get("/api/catalog/products/no-brand/").status_code == 404


@pytest.mark.django_db
def test_product_of_a_hidden_brand_stays_hidden(client) -> None:
    product = ProductFactory()
    product.brand.is_active = False
    product.brand.save()
    assert client.get("/api/catalog/products/").json()["data"]["results"] == []
