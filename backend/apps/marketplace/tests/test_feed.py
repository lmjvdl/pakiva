import xml.etree.ElementTree as ET

import pytest
from rest_framework.test import APIClient

from apps.catalog.models import AttributeKind, ProductAttributeValue, ProductImage
from apps.catalog.tests.factories import AttributeFactory, BrandFactory, CategoryFactory, ProductFactory
from apps.marketplace.models import FeedLog
from apps.marketplace.tests.conftest import feed


@pytest.mark.django_db
def test_requires_valid_token(mp) -> None:
    client = APIClient()
    assert client.get(f"/api/marketplace/feed/{mp.slug}/").status_code == 401
    assert client.get(f"/api/marketplace/feed/{mp.slug}/", {"token": "wrong"}).status_code == 401
    assert client.get("/api/marketplace/feed/nope/", {"token": mp.token}).status_code == 404
    assert client.get(f"/api/marketplace/feed/{mp.slug}/", HTTP_AUTHORIZATION=f"Bearer {mp.token}").status_code == 200
    assert client.get(f"/api/marketplace/feed/{mp.slug}/", HTTP_X_FEED_TOKEN=mp.token).status_code == 200


@pytest.mark.django_db
def test_inactive_marketplace_is_hidden(mp) -> None:
    mp.is_active = False
    mp.save()
    assert feed(APIClient(), mp).status_code == 404


@pytest.mark.django_db
def test_json_item_shape_prices_and_no_cost(mp) -> None:
    product = ProductFactory(price=100_000, discount_percent=20, cost_price=55_555, stock=4, short_description="کوتاه")
    ProductImage.objects.create(product=product, image="products/a.jpg")
    attribute = AttributeFactory(name="ظرفیت", kind=AttributeKind.NUMBER)
    ProductAttributeValue.objects.create(product=product, attribute=attribute, value_number=250)
    response = feed(APIClient(), mp)
    body = response.content.decode()
    data = response.json()
    item = data["products"][0]
    assert data["count"] == 1 and data["page"] == 1 and data["max_pages"] == 1
    assert item["current_price"] == 80_000 and item["old_price"] == 100_000 and item["currency"] == "IRT"
    assert item["availability"] == "instock" and item["page_unique"] == str(product.pk)
    assert item["spec"] == {"ظرفیت": 250.0} and item["image_link"].endswith("/media/products/a.jpg")
    assert "utm_source=torob" in item["page_url"] and f"/product/{product.slug}" in item["page_url"]
    assert "cost_price" not in body and "55555" not in body


@pytest.mark.django_db
def test_markup_and_rial_unit_multiplies_stored_toman_by_ten(mp) -> None:
    ProductFactory(price=100_000, discount_percent=0)
    mp.price_unit, mp.price_markup_percent = "rial", 10
    mp.save()
    item = feed(APIClient(), mp).json()["products"][0]
    assert item["current_price"] == 1_100_000 and item["old_price"] is None and item["currency"] == "IRR"


@pytest.mark.django_db
def test_stock_rules(mp) -> None:
    ProductFactory(stock=0, slug="out")
    ProductFactory(stock=3, slug="low")
    ProductFactory(stock=30, slug="ok")
    assert {p["page_unique"] for p in feed(APIClient(), mp).json()["products"]} != set()
    assert len(feed(APIClient(), mp).json()["products"]) == 2
    mp.include_out_of_stock = True
    mp.save()
    assert len(feed(APIClient(), mp).json()["products"]) == 3
    mp.include_out_of_stock, mp.min_stock = False, 10
    mp.save()
    assert [p["stock"] for p in feed(APIClient(), mp).json()["products"]] == [30]


@pytest.mark.django_db
def test_inactive_products_and_brands_excluded(mp) -> None:
    ProductFactory(is_active=False)
    ProductFactory(brand=BrandFactory(is_active=False))
    assert feed(APIClient(), mp).json()["count"] == 0


@pytest.mark.django_db
def test_category_scope_includes_descendants(mp) -> None:
    root = CategoryFactory()
    child = CategoryFactory(parent=root)
    inside = ProductFactory(category=child)
    ProductFactory()
    mp.categories.add(root)
    products = feed(APIClient(), mp).json()["products"]
    assert [p["page_unique"] for p in products] == [str(inside.pk)]
    assert products[0]["category_path"].endswith(child.name) and root.name in products[0]["category_path"]


@pytest.mark.django_db
def test_pagination_and_limits(mp, settings) -> None:
    settings.MARKETPLACE_FEED_MAX_PAGE_SIZE = 5
    for _ in range(12):
        ProductFactory()
    first = feed(APIClient(), mp, page_size=100)
    assert len(first.json()["products"]) == 5 and first.json()["max_pages"] == 3 and first["X-Total-Count"] == "12"
    assert len(feed(APIClient(), mp, page=3).json()["products"]) == 2
    assert feed(APIClient(), mp, page="x").status_code == 400
    assert feed(APIClient(), mp, format="yaml").status_code == 400


@pytest.mark.django_db
def test_xml_feed_is_valid_google_merchant(mp) -> None:
    ProductFactory(title="یخچال & فنجان", price=100_000, discount_percent=10)
    response = feed(APIClient(), mp, format="xml")
    assert response["Content-Type"].startswith("application/xml")
    root = ET.fromstring(response.content)
    ns = {"g": "http://base.google.com/ns/1.0"}
    item = root.find("channel/item")
    assert item is not None and item.findtext("title") == "یخچال & فنجان"
    assert item.findtext("g:availability", namespaces=ns) == "in stock"
    assert item.findtext("g:price", namespaces=ns) == "100000 IRT" and item.findtext("g:sale_price", namespaces=ns) == "90000 IRT"


@pytest.mark.django_db
def test_csv_feed_is_formula_safe(mp) -> None:
    ProductFactory(title="=SUM(1)")
    body = feed(APIClient(), mp, format="csv").content.decode("utf-8")
    assert body.startswith("﻿page_unique,") and "'=SUM(1)" in body


@pytest.mark.django_db
def test_requests_are_logged(mp) -> None:
    ProductFactory()
    feed(APIClient(), mp, format="json")
    log = FeedLog.objects.get()
    assert (log.marketplace, log.format, log.items, log.page) == (mp, "json", 1, 1)
