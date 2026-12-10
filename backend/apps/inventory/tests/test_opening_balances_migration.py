from importlib import import_module

import pytest
from django.apps import apps as django_apps

from apps.catalog.models import Color, ProductVariant
from apps.catalog.tests.factories import ProductFactory
from apps.inventory.models import StockMovement
from apps.inventory.services.audit import find_mismatches

migration = import_module("apps.inventory.migrations.0002_opening_balances")


@pytest.mark.django_db
def test_existing_stock_becomes_opening_movements_and_the_ledger_matches() -> None:
    plain = ProductFactory(stock=7)
    empty = ProductFactory(stock=0)
    colored = ProductFactory(stock=0)
    white, black = Color.objects.get(name="سفید"), Color.objects.get(name="مشکی")
    ProductVariant.objects.create(product=colored, color=white, stock=3)
    ProductVariant.objects.create(product=colored, color=black, stock=0)
    type(colored).objects.filter(pk=colored.pk).update(stock=3)
    assert find_mismatches()

    migration.create_opening_movements(django_apps, None)

    movements = StockMovement.objects.all()
    assert {(m.product_id, m.color_name, m.delta, m.balance_after) for m in movements} == {(plain.pk, "", 7, 7), (colored.pk, "سفید", 3, 3)}
    assert all(m.kind == "initial" for m in movements) and not movements.filter(product=empty).exists()
    assert find_mismatches() == []
