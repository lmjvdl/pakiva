import pytest

from apps.catalog.models import AttributeOption, Color, ProductAttributeValue, ProductVariant
from apps.catalog.tests.factories import AttributeFactory, BrandFactory, CategoryFactory, ProductFactory

URL = "/api/catalog/facets/"


def facets(client, **params) -> dict:
    return client.get(URL, params).json()["data"]


def counts(rows: list[dict], key: str = "value") -> dict:
    return {row[key]: row["count"] for row in rows}


@pytest.fixture
def phones(db):
    """Three phones of two brands in a sub-category; the attribute belongs to the sub-category only."""
    root = CategoryFactory(slug="phones")
    leaf = CategoryFactory(slug="samsung", parent=root)
    network = AttributeFactory(slug="network", kind="choice")
    network.categories.add(leaf)
    options = {value: AttributeOption.objects.create(attribute=network, value=value, sort_order=order) for order, value in enumerate(("4G", "5G", "3G"))}
    size = AttributeFactory(slug="size", kind="number")
    one, two = BrandFactory(slug="one"), BrandFactory(slug="two")
    for slug, brand, price, net, inches in (("a", one, 100, "4G", 5), ("b", one, 200, "5G", 6), ("c", two, 300, "5G", 7)):
        product = ProductFactory(slug=slug, category=leaf, brand=brand, price=price)
        ProductAttributeValue.objects.create(product=product, attribute=network, option=options[net])
        ProductAttributeValue.objects.create(product=product, attribute=size, value_number=inches)
    return root


def test_attributes_of_sub_categories_show_everywhere_with_only_their_used_values(client, phones) -> None:
    for params in ({}, {"category": "phones"}):
        attributes = {row["slug"]: row for row in facets(client, **params)["attributes"]}
        assert counts(attributes["network"]["options"]) == {"4G": 1, "5G": 2}
        assert attributes["size"]["range"] == {"min": 5, "max": 7}


def test_each_group_is_counted_under_the_other_filters(client, phones) -> None:
    data = facets(client, **{"brand": "one", "attr.network": "5G"})
    assert counts(data["brands"], "slug") == {"one": 1, "two": 1}
    network = next(row for row in data["attributes"] if row["slug"] == "network")
    assert counts(network["options"]) == {"4G": 1, "5G": 1}
    assert data["price"] == {"min": 200, "max": 200}


def test_price_number_and_search_narrow_the_counts(client, phones) -> None:
    assert counts(facets(client, min_price="150")["brands"], "slug") == {"one": 1, "two": 1}
    assert counts(facets(client, **{"attr.size.max": "6"})["brands"], "slug") == {"one": 2, "two": 0}
    assert facets(client, min_price="abc")["price"] == {"min": 100, "max": 300}
    assert facets(client, search="nothing-like-this") == {"price": {"min": None, "max": None}, "brands": [], "colors": [], "attributes": []}


def test_colors_in_stock_are_listed(client, phones) -> None:
    product = ProductFactory(slug="d")
    red, blue = Color.objects.create(name="قرمز تست", hex_code="#aa0000"), Color.objects.create(name="آبی تست", hex_code="#0000aa")
    ProductVariant.objects.create(product=product, color=red, stock=2)
    ProductVariant.objects.create(product=product, color=blue, stock=0)
    assert counts(facets(client)["colors"], "id") == {red.pk: 1}


def test_query_count_does_not_grow_with_the_filters(client, phones, django_assert_max_num_queries) -> None:
    with django_assert_max_num_queries(10):
        facets(client, **{"category": "phones", "brand": "one", "attr.network": "5G,4G", "attr.size.min": "5"})


def test_staff_lists_filter_by_attribute_and_category_branch(staff_api, role_api, phones) -> None:
    for url in ("/api/admin/inventory/stock/", "/api/admin/catalog/products/"):
        params = {"category": phones.pk, "brand": "one", "attr.network": "5G"}
        assert [row["title"] for row in staff_api.get(url, params).json()["data"]["results"]] == [_title("b")]
        assert counts(staff_api.get(f"{url}facets/", params).json()["data"]["brands"], "slug") == {"one": 1, "two": 1}
    seller = role_api("inventory.counter.sell")
    assert seller.get("/api/admin/inventory/stock/facets/").status_code == 200
    assert seller.get("/api/admin/catalog/products/facets/").status_code == 403


def _title(slug: str) -> str:
    from apps.catalog.models import Product

    return Product.objects.get(slug=slug).title
