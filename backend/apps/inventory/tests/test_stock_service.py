from unittest.mock import patch

import pytest
from django.db import connection
from django.db.models import Sum

from apps.catalog.models import Product, ProductVariant
from apps.common.exceptions import DomainError
from apps.inventory.models import MovementKind, StockMovement
from apps.inventory.services.stock import change_stock, low_stock_level, set_stock
from apps.inventory.tests.conftest import stocked_product, stocked_variants


def ledger_sum(**filters) -> int:
    return StockMovement.objects.filter(**filters).aggregate(total=Sum("delta"))["total"] or 0


@pytest.mark.django_db
def test_change_stock_updates_counter_and_records_movement(admin) -> None:
    product = stocked_product(10)
    movement = change_stock(product_id=product.pk, delta=-3, kind=MovementKind.ADJUSTMENT, note="count", reference="X1")
    product.refresh_from_db()
    assert product.stock == 7
    assert (movement.delta, movement.balance_after, movement.kind, movement.reference, movement.note) == (-3, 7, "adjustment", "X1", "count")
    assert movement.product_title == product.title and movement.sku == product.sku and movement.color_name == ""


@pytest.mark.django_db
def test_stock_never_goes_negative() -> None:
    product = stocked_product(2)
    with pytest.raises(DomainError):
        change_stock(product_id=product.pk, delta=-3, kind=MovementKind.ADJUSTMENT)
    product.refresh_from_db()
    assert product.stock == 2 and ledger_sum(product=product) == 2


@pytest.mark.django_db
def test_last_unit_cannot_be_sold_twice() -> None:
    product = stocked_product(1)
    change_stock(product_id=product.pk, delta=-1, kind=MovementKind.ORDER_RESERVE)
    with pytest.raises(DomainError):
        change_stock(product_id=product.pk, delta=-1, kind=MovementKind.ORDER_RESERVE)
    assert Product.objects.get(pk=product.pk).stock == 0


@pytest.mark.django_db
def test_zero_change_is_rejected() -> None:
    product = stocked_product(1)
    with pytest.raises(DomainError):
        change_stock(product_id=product.pk, delta=0, kind=MovementKind.ADJUSTMENT)


@pytest.mark.django_db
@pytest.mark.parametrize("kind", [MovementKind.INITIAL, MovementKind.RECEIPT, MovementKind.ORDER_RELEASE, MovementKind.RETURN])
def test_increase_only_kinds_reject_negative_delta(kind) -> None:
    product = stocked_product(5)
    with pytest.raises(DomainError):
        change_stock(product_id=product.pk, delta=-1, kind=kind)


@pytest.mark.django_db
@pytest.mark.parametrize("kind", [MovementKind.ORDER_RESERVE, MovementKind.DAMAGE, MovementKind.LOSS])
def test_decrease_only_kinds_reject_positive_delta(kind) -> None:
    product = stocked_product(5)
    with pytest.raises(DomainError):
        change_stock(product_id=product.pk, delta=1, kind=kind)


@pytest.mark.django_db
def test_color_product_must_be_addressed_by_color() -> None:
    product, _ = stocked_variants(سفید=3)
    with pytest.raises(DomainError):
        change_stock(product_id=product.pk, delta=1, kind=MovementKind.RECEIPT)


@pytest.mark.django_db
def test_variant_must_belong_to_the_product() -> None:
    product, _ = stocked_variants(سفید=3)
    _, other = stocked_variants(مشکی=3)
    with pytest.raises(DomainError):
        change_stock(product_id=product.pk, variant_id=other["مشکی"].pk, delta=1, kind=MovementKind.RECEIPT)


@pytest.mark.django_db
def test_variant_change_keeps_product_total_in_sync() -> None:
    product, variants = stocked_variants(سفید=3, مشکی=4)
    movement = change_stock(product_id=product.pk, variant_id=variants["سفید"].pk, delta=-2, kind=MovementKind.DAMAGE)
    product.refresh_from_db()
    variants["سفید"].refresh_from_db()
    assert variants["سفید"].stock == 1 and product.stock == 5
    assert movement.balance_after == 1 and movement.color_name == "سفید"
    assert product.stock == sum(v.stock for v in product.variants.all())


@pytest.mark.django_db
def test_color_cannot_go_negative_even_if_other_colors_have_stock() -> None:
    product, variants = stocked_variants(سفید=1, مشکی=50)
    with pytest.raises(DomainError):
        change_stock(product_id=product.pk, variant_id=variants["سفید"].pk, delta=-2, kind=MovementKind.ADJUSTMENT)
    assert Product.objects.get(pk=product.pk).stock == 51


@pytest.mark.django_db
def test_set_stock_books_only_the_difference() -> None:
    product = stocked_product(10)
    assert set_stock(product_id=product.pk, quantity=10) is None
    movement = set_stock(product_id=product.pk, quantity=4, kind=MovementKind.STOCKTAKE)
    assert movement is not None and movement.delta == -6 and movement.balance_after == 4
    up = set_stock(product_id=product.pk, quantity=9)
    assert up is not None and up.delta == 5 and up.kind == MovementKind.MANUAL_EDIT


@pytest.mark.django_db
def test_movements_are_immutable() -> None:
    movement = change_stock(product_id=stocked_product(1).pk, delta=1, kind=MovementKind.RECEIPT)
    movement.note = "tampered"
    with pytest.raises(ValueError):
        movement.save()


@pytest.mark.django_db
def test_ledger_sum_always_equals_stock_after_a_mixed_sequence() -> None:
    product, variants = stocked_variants(سفید=5, مشکی=5)
    plain = stocked_product(8)
    steps = [(-2, "سفید"), (3, "مشکی"), (-5, "مشکی"), (4, "سفید")]
    kinds = {True: MovementKind.RECEIPT, False: MovementKind.ADJUSTMENT}
    for delta, color in steps:
        change_stock(product_id=product.pk, variant_id=variants[color].pk, delta=delta, kind=kinds[delta > 0])
    change_stock(product_id=plain.pk, delta=-8, kind=MovementKind.ADJUSTMENT)
    for variant in ProductVariant.objects.filter(product=product):
        assert variant.stock == ledger_sum(variant=variant)
    assert Product.objects.get(pk=product.pk).stock == ledger_sum(product=product)
    assert Product.objects.get(pk=plain.pk).stock == ledger_sum(product=plain) == 0


@pytest.mark.django_db
def test_history_survives_product_deletion() -> None:
    product = stocked_product(3)
    title = product.title
    product.delete()
    movement = StockMovement.objects.get()
    assert movement.product_id is None and movement.product_title == title


@pytest.mark.django_db(transaction=True)
@pytest.mark.skipif(connection.vendor == "sqlite", reason="needs row locks; run with TEST_DATABASE_URL=postgres")
def test_concurrent_reservations_never_oversell() -> None:
    from concurrent.futures import ThreadPoolExecutor

    from django.db import connections

    product = stocked_product(5)

    def reserve(_: int) -> bool:
        try:
            change_stock(product_id=product.pk, delta=-1, kind=MovementKind.ORDER_RESERVE)
            return True
        except DomainError:
            return False
        finally:
            connections.close_all()

    with ThreadPoolExecutor(max_workers=12) as pool:
        results = list(pool.map(reserve, range(12)))
    assert sum(results) == 5 and Product.objects.get(pk=product.pk).stock == 0


@pytest.mark.django_db
def test_low_stock_level_prefers_the_product_setting(settings) -> None:
    settings.LOW_STOCK_THRESHOLD = 5
    product = stocked_product(10)
    assert low_stock_level(product) == 5
    product.reorder_level = 8
    assert low_stock_level(product) == 8


@pytest.mark.django_db
def test_crossing_the_low_stock_level_publishes_once(settings) -> None:
    settings.LOW_STOCK_THRESHOLD = 5
    product = stocked_product(8)
    with patch("apps.inventory.services.stock.publish_event") as publish, patch("django.db.transaction.on_commit", lambda fn: fn()):
        change_stock(product_id=product.pk, delta=-2, kind=MovementKind.ORDER_RESERVE)  # 6 left: still fine
        publish.assert_not_called()
        change_stock(product_id=product.pk, delta=-1, kind=MovementKind.ORDER_RESERVE)  # 5 left: crossed
        change_stock(product_id=product.pk, delta=-1, kind=MovementKind.ORDER_RESERVE)  # already low: silent
    assert publish.call_count == 1
    assert publish.call_args.args[0] == "low_stock" and product.title in publish.call_args.args[1]


@pytest.mark.django_db
def test_running_out_completely_has_its_own_wording(settings) -> None:
    settings.LOW_STOCK_THRESHOLD = 0
    product = stocked_product(1)
    with patch("apps.inventory.services.stock.publish_event") as publish, patch("django.db.transaction.on_commit", lambda fn: fn()):
        change_stock(product_id=product.pk, delta=-1, kind=MovementKind.ORDER_RESERVE)
    assert "ناموجود" in publish.call_args.args[1]


@pytest.mark.django_db
def test_running_out_alerts_even_when_the_product_was_already_low(settings) -> None:
    settings.LOW_STOCK_THRESHOLD = 5
    product = stocked_product(2)
    with patch("apps.inventory.services.stock.publish_event") as publish, patch("django.db.transaction.on_commit", lambda fn: fn()):
        change_stock(product_id=product.pk, delta=-1, kind=MovementKind.ORDER_RESERVE)  # 1 left, already low: silent
        publish.assert_not_called()
        change_stock(product_id=product.pk, delta=-1, kind=MovementKind.ORDER_RESERVE)  # 0 left: sold out
    assert publish.call_count == 1 and "ناموجود" in publish.call_args.args[1]


@pytest.mark.django_db
def test_increasing_stock_never_alerts() -> None:
    product = stocked_product(0)
    with patch("apps.inventory.services.stock.publish_event") as publish, patch("django.db.transaction.on_commit", lambda fn: fn()):
        change_stock(product_id=product.pk, delta=3, kind=MovementKind.RECEIPT)
    publish.assert_not_called()
