import pytest
from django.db import connection
from django.db.migrations.executor import MigrationExecutor

from apps.common.money import rial_to_toman, toman_to_rial


def test_toman_and_rial_round_trip() -> None:
    assert toman_to_rial(12_500) == 125_000
    assert rial_to_toman(125_000) == 12_500
    assert rial_to_toman(toman_to_rial(7)) == 7


def test_rial_to_toman_rounds_to_the_nearest_toman() -> None:
    assert rial_to_toman(104) == 10 and rial_to_toman(106) == 11


@pytest.mark.django_db(transaction=True)
def test_data_migrations_rescale_existing_amounts_and_fixed_discount_codes() -> None:
    executor = MigrationExecutor(connection)
    before = [("catalog", "0014_product_image_kind"), ("marketing", "0001_initial")]
    after = [("catalog", "0016_help_text_in_toman"), ("marketing", "0003_help_text_in_toman")]
    executor.migrate(before)
    old_apps = executor.loader.project_state(before).apps
    brand = old_apps.get_model("brands", "Brand").objects.create(name="B", slug="b")
    category = old_apps.get_model("catalog", "Category").objects.create(name="C", slug="c")
    owner = old_apps.get_model("owners", "Owner").objects.create(name="O")
    product = old_apps.get_model("catalog", "Product").objects.create(
        title="P", slug="p", sku="SKU1", brand=brand, owner=owner, category=category, price=1_250_000, cost_price=900_000,
        length_cm=1, width_cm=1, height_cm=1,
    )
    code_model = old_apps.get_model("marketing", "DiscountCode")
    fixed = code_model.objects.create(code="FIX", kind="fixed", value=500_000, min_order_amount=2_000_000)
    percent = code_model.objects.create(code="PCT", kind="percent", value=15, max_discount=1_000_000)

    executor = MigrationExecutor(connection)
    executor.migrate(after)
    new_apps = executor.loader.project_state(after).apps
    product = new_apps.get_model("catalog", "Product").objects.get(pk=product.pk)
    assert (product.price, product.cost_price) == (125_000, 90_000)
    code_model = new_apps.get_model("marketing", "DiscountCode")
    assert (code_model.objects.get(pk=fixed.pk).value, code_model.objects.get(pk=fixed.pk).min_order_amount) == (50_000, 200_000)
    assert (code_model.objects.get(pk=percent.pk).value, code_model.objects.get(pk=percent.pk).max_discount) == (15, 100_000)

    # leave the shared test database on the latest schema for the tests that run after this one
    executor = MigrationExecutor(connection)
    executor.migrate(executor.loader.graph.leaf_nodes())
