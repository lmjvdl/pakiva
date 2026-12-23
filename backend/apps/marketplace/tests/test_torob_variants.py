import pytest
from django.conf import settings
from rest_framework.test import APIClient

from apps.catalog.models import Color, ProductVariant
from apps.catalog.tests.factories import ProductFactory
from apps.marketplace.selectors.torob import all_unit_ids
from apps.marketplace.services.torob_items import torob_page_url
from apps.marketplace.views import torob as torob_view

URL = "/api/marketplace/torob/v3/products"


@pytest.fixture
def ask(mp, signer):
    mp.publishing_enabled = True
    mp.save()

    def send(body: dict) -> dict:
        response = APIClient().post(URL, body, format="json", HTTP_X_TOROB_TOKEN=signer(), HTTP_X_TOROB_TOKEN_VERSION="1")
        assert response.status_code == 200, response.content
        return response.json()

    return send


@pytest.fixture
def product(db):
    """Sold-out red, blue (3 left) and a dearer green (4 left)."""
    item = ProductFactory(title="کالا", slug="multi", price=1000, discount_percent=10, stock=7, option_title="مدل", warranty_info="گارانتی ۱۸ ماهه")
    for order, (name, stock, delta) in enumerate([("قرمز", 0, 0), ("آبی", 3, 0), ("سبز", 4, 500)]):
        color = Color.objects.create(name=f"{name} تست", hex_code="#112233")
        ProductVariant.objects.create(product=item, color=color, option_name="الف", stock=stock, price_delta=delta, cost_delta=7, sort_order=order)
    return item


def ids(data: dict) -> list[str]:
    return [item["page_unique"] for item in data["products"]]


def test_each_variant_is_its_own_item_in_one_group(ask, product) -> None:
    _, blue, green = product.variants.all()
    data = ask({"page": 1, "sort": "date_added_desc"})
    assert data["total"] == 2 and ids(data) == [f"{product.pk}_{green.pk}", f"{product.pk}_{blue.pk}"]
    item = data["products"][0]
    assert item["product_group_id"] == str(product.pk)
    assert (item["current_price"], item["old_price"], item["availability"]) == (1350, 1500, True)
    assert item["title"] == "کالا - الف · سبز تست"
    assert item["spec"]["رنگ"] == "سبز تست" and item["spec"]["مدل"] == "الف"
    assert item["page_url"] == f"{settings.FRONTEND_URL.rstrip('/')}/product/multi?variant={green.pk}"
    assert "cost" not in str(data)


def test_sold_out_variants_are_listed_as_unavailable_when_allowed(ask, mp, product) -> None:
    mp.include_out_of_stock = True
    mp.save()
    data = ask({"page": 1, "sort": "date_added_desc"})
    assert data["total"] == 3
    red = data["products"][-1]
    assert red["availability"] is False and red["current_price"] == 0


def test_guarantee_is_sent_only_when_the_product_has_one(ask, product) -> None:
    plain = ProductFactory(slug="plain")
    items = {item["page_unique"]: item for item in ask({"page": 1, "sort": "date_added_desc"})["products"]}
    assert "guarantee" not in items[str(plain.pk)] and "product_group_id" not in items[str(plain.pk)]
    assert all(item["guarantee"] == "گارانتی ۱۸ ماهه" for key, item in items.items() if key != str(plain.pk))


def test_lookups_return_exactly_the_requested_variant(ask, product) -> None:
    red, blue, green = product.variants.all()
    by_id = ask({"page_uniques": [f"{product.pk}_{green.pk}"]})
    by_url = ask({"page_urls": [torob_page_url("multi", green.pk) + "&utm_source=torob"]})
    assert by_id == by_url and ids(by_id) == [f"{product.pk}_{green.pk}"]
    assert ids(ask({"page_urls": [torob_page_url("multi", None)]})) == [f"{product.pk}_{blue.pk}"]
    assert ids(ask({"page_uniques": [str(product.pk), f"{product.pk}_{red.pk}", "x_1", "²"]})) == []
    assert ids(ask({"page_urls": [torob_page_url("multi", 999_999)]})) == []


@pytest.mark.parametrize("by_cursor", [True, False])
def test_paging_visits_every_unit_once_even_inside_a_product(ask, product, monkeypatch, by_cursor: bool) -> None:
    monkeypatch.setattr(torob_view, "PAGE_SIZE", 1)
    older, newer = ProductFactory(), ProductFactory()
    expected = {str(older.pk), str(newer.pk), *(f"{product.pk}_{v.pk}" for v in product.variants.all() if v.stock)}
    seen: list[str] = []
    if by_cursor:
        body: dict = {"sort": "product_id_desc"}
        while body:
            data = ask(body)
            seen += ids(data)
            body = {"sort": "product_id_desc", "cursor": data["next_cursor"]} if data["next_cursor"] else {}
    else:
        pages = ask({"page": 1, "sort": "date_updated_desc"})["max_pages"]
        for page in range(1, pages + 1):
            seen += ids(ask({"page": page, "sort": "date_updated_desc"}))
    assert len(seen) == 4 and set(seen) == expected


def test_sync_covers_every_variant(product) -> None:
    plain = ProductFactory()
    assert sorted(all_unit_ids()) == sorted([str(plain.pk), *(f"{product.pk}_{v.pk}" for v in product.variants.all())])
