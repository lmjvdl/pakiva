import re
from datetime import date

from django.db import transaction
from django.utils import timezone

from apps.accounts.models import User
from apps.catalog.models import Product
from apps.common.exceptions import DomainError
from apps.inventory import messages
from apps.inventory.models import MovementKind, StockUnit, StockUnitEvent, UnitStatus
from apps.inventory.services.stock import change_stock

_IMEI = re.compile(r"^\d{15}$")


def normalize_serial(raw: str) -> str:
    return re.sub(r"\s+", "", raw).upper()


def _luhn_ok(number: str) -> bool:
    total = 0
    for index, char in enumerate(reversed(number)):
        digit = int(char)
        if index % 2 == 1:
            digit = digit * 2 - 9 if digit > 4 else digit * 2
        total += digit
    return total % 10 == 0


def clean_serials(raw: list[str], *, expected: int | None = None) -> list[str]:
    """Normalise, deduplicate-check and validate (15-digit values must be valid IMEIs) a list of serials."""
    serials = [normalize_serial(item) for item in raw if normalize_serial(item)]
    if expected is not None and len(serials) != expected:
        raise DomainError(messages.SERIAL_COUNT_MISMATCH)
    seen: set[str] = set()
    for serial in serials:
        if serial in seen:
            raise DomainError(messages.SERIAL_DUPLICATE.format(serial=serial))
        seen.add(serial)
        if _IMEI.match(serial) and not _luhn_ok(serial):
            raise DomainError(messages.SERIAL_INVALID_IMEI.format(serial=serial))
    return serials


def _event(unit: StockUnit, kind: str, note: str = "", actor: User | None = None) -> None:
    StockUnitEvent.objects.create(unit=unit, kind=kind, note=note, actor=actor)


def add_months(start: date, months: int) -> date:
    """`start` plus whole calendar months (day clamped to the target month's length)."""
    index = start.month - 1 + months
    year, month = start.year + index // 12, index % 12 + 1
    day = min(start.day, [31, 29 if year % 4 == 0 and (year % 100 or year % 400 == 0) else 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1])
    return date(year, month, day)


def warranty_end(product: Product, sold_on: date) -> date | None:
    return add_months(sold_on, product.warranty_months) if product.warranty_months else None


@transaction.atomic
def receive_units(*, product: Product, variant_id: int | None, serials: list[str], unit_cost: int, receipt, actor: User | None) -> list[StockUnit]:
    """Create the in-stock units of a confirmed receipt line (stock itself is changed by the receipt)."""
    serials = clean_serials(serials, expected=len(serials))
    existing = StockUnit.objects.filter(serial__in=serials).values_list("serial", flat=True).first()
    if existing:
        raise DomainError(messages.SERIAL_EXISTS.format(serial=existing))
    units = [StockUnit.objects.create(product=product, variant_id=variant_id, serial=serial, cost=unit_cost, receipt=receipt) for serial in serials]
    for unit in units:
        _event(unit, "received", receipt.number, actor)
    return units


def lock_in_stock_unit(product: Product, serial: str) -> StockUnit:
    unit = StockUnit.objects.select_for_update().filter(serial=normalize_serial(serial)).first()
    if unit is None or unit.status != UnitStatus.IN_STOCK:
        raise DomainError(messages.SERIAL_NOT_IN_STOCK.format(serial=normalize_serial(serial)))
    if unit.product_id != product.pk:
        raise DomainError(messages.SERIAL_WRONG_PRODUCT.format(serial=unit.serial))
    return unit


def mark_sold(unit: StockUnit, *, price: int, sale=None, order_item=None, buyer_name: str = "", buyer_mobile: str = "", actor: User | None = None) -> StockUnit:
    now = timezone.now()
    unit.status, unit.sold_at, unit.sold_price = UnitStatus.SOLD, now, price
    unit.sale, unit.order_item, unit.buyer_name, unit.buyer_mobile = sale, order_item, buyer_name, buyer_mobile
    unit.warranty_ends_on = warranty_end(unit.product, timezone.localdate(now))
    unit.save()
    _event(unit, "sold", f"#{sale.pk}" if sale else (order_item.order.number if order_item else ""), actor)
    return unit


def release_sale_unit(sale_id: int) -> None:
    """A voided in-store sale puts its unit back on the shelf."""
    for unit in StockUnit.objects.select_for_update().filter(sale_id=sale_id):
        _clear_sale(unit, "sale_voided")


def release_order_units(order_id: int) -> None:
    """A cancelled order puts its assigned units back on the shelf."""
    for unit in StockUnit.objects.select_for_update().filter(order_item__order_id=order_id):
        _clear_sale(unit, "order_cancelled")


def _clear_sale(unit: StockUnit, kind: str) -> None:
    unit.status, unit.sale, unit.order_item = UnitStatus.IN_STOCK, None, None
    unit.sold_at = unit.sold_price = unit.warranty_ends_on = None
    unit.buyer_name = unit.buyer_mobile = ""
    unit.save()
    _event(unit, kind)


@transaction.atomic
def set_defective(unit: StockUnit, actor: User | None, note: str = "") -> StockUnit:
    """An in-stock unit turns out broken: it leaves sellable stock and its cost is booked as waste."""
    unit = StockUnit.objects.select_for_update().get(pk=unit.pk)
    if unit.status != UnitStatus.IN_STOCK:
        raise DomainError(messages.UNIT_BAD_STATE)
    change_stock(product_id=unit.product_id, variant_id=unit.variant_id, delta=-1, kind=MovementKind.DAMAGE, actor=actor, unit_cost=unit.cost, note=unit.serial)
    unit.status = UnitStatus.DEFECTIVE
    unit.note = note or unit.note
    unit.save()
    _event(unit, "defective", note, actor)
    return unit


@transaction.atomic
def repair(unit: StockUnit, actor: User | None) -> StockUnit:
    """A defective unit was repaired and is sellable again."""
    unit = StockUnit.objects.select_for_update().get(pk=unit.pk)
    if unit.status != UnitStatus.DEFECTIVE:
        raise DomainError(messages.UNIT_BAD_STATE)
    change_stock(product_id=unit.product_id, variant_id=unit.variant_id, delta=1, kind=MovementKind.ADJUSTMENT, actor=actor, unit_cost=unit.cost, note=unit.serial)
    unit.status = UnitStatus.IN_STOCK
    unit.save()
    _event(unit, "repaired", "", actor)
    return unit


@transaction.atomic
def write_off(unit: StockUnit, actor: User | None, note: str = "") -> StockUnit:
    """Remove a unit for good (lost, scrapped). An in-stock unit also leaves the stock count and is booked as a loss."""
    unit = StockUnit.objects.select_for_update().get(pk=unit.pk)
    if unit.status not in (UnitStatus.IN_STOCK, UnitStatus.DEFECTIVE):
        raise DomainError(messages.UNIT_BAD_STATE)
    if unit.status == UnitStatus.IN_STOCK:
        change_stock(product_id=unit.product_id, variant_id=unit.variant_id, delta=-1, kind=MovementKind.LOSS, actor=actor, unit_cost=unit.cost, note=unit.serial)
    unit.status = UnitStatus.WRITTEN_OFF
    unit.note = note or unit.note
    unit.save()
    _event(unit, "written_off", note, actor)
    return unit


@transaction.atomic
def reinstate(unit: StockUnit, actor: User | None) -> StockUnit:
    """A sold unit came back through a return whose stock the return flow already restored: only the unit record changes."""
    unit = StockUnit.objects.select_for_update().get(pk=unit.pk)
    if unit.status != UnitStatus.SOLD:
        raise DomainError(messages.UNIT_BAD_STATE)
    _clear_sale(unit, "returned")
    return unit


def warranty_state(unit: StockUnit, today: date | None = None) -> dict[str, object]:
    today = today or timezone.localdate()
    if unit.warranty_ends_on is None:
        return {"active": False, "days_left": 0}
    return {"active": unit.warranty_ends_on >= today, "days_left": max(0, (unit.warranty_ends_on - today).days)}




@transaction.atomic
def assign_order_item(order_item_id: int, serials: list[str], actor: User | None) -> list[StockUnit]:
    """Attach the physical units to a paid online order line; at completion the cost difference is booked."""
    from apps.accounting.posting.sales import post_serial_cost_adjustment
    from apps.orders.models import OrderItem

    item = OrderItem.objects.select_for_update(of=("self",)).select_related("order", "product").get(pk=order_item_id)
    assigned = StockUnit.objects.filter(order_item=item).count()
    serials = clean_serials(serials)
    if item.product is None or not item.product.tracks_serials or not serials or assigned + len(serials) > item.quantity:
        raise DomainError(messages.ASSIGN_ITEM_INVALID)
    units = [mark_sold(lock_in_stock_unit(item.product, serial), price=item.unit_price, order_item=item, buyer_name=item.order.receiver_name,
                       buyer_mobile=item.order.receiver_mobile, actor=actor) for serial in serials]
    if assigned + len(units) == item.quantity:
        post_serial_cost_adjustment(item.pk)
    return units


@transaction.atomic
def trade_in(
    *, product: Product, variant_id: int | None, serial: str, cost: int, seller_name: str, payment_account, entry_date: date, actor: User | None, note: str = "",
) -> StockUnit:
    """Buy a used device from a customer: it enters stock at the price paid, money leaves the chosen cash/bank account."""
    from apps.accounting.models import Account
    from apps.accounting.services.journal import LineInput, post_entry

    if not product.tracks_serials:
        raise DomainError(messages.SERIAL_NOT_TRACKED)
    serial = clean_serials([serial], expected=1)[0]
    unit = StockUnit.objects.select_for_update().filter(serial=serial).first()
    if unit is not None and unit.status != UnitStatus.SOLD:
        raise DomainError(messages.SERIAL_EXISTS.format(serial=serial))
    if unit is None:
        unit = StockUnit.objects.create(product=product, variant_id=variant_id, serial=serial, cost=cost)
    else:
        _clear_sale(unit, "traded_in_again")
        unit.cost = cost
        unit.save(update_fields=["cost", "updated_at"])
    change_stock(product_id=product.pk, variant_id=variant_id, delta=1, kind=MovementKind.RECEIPT, actor=actor, unit_cost=cost, reference="TRADEIN", note=serial)
    if cost > 0:
        post_entry(
            entry_date=entry_date, description=f"خرید دستگاه دست‌دوم {serial} از {seller_name}",
            lines=[LineInput(Account.objects.get(code="1109"), debit=cost), LineInput(payment_account, credit=cost)], user=actor,
        )
    _event(unit, "traded_in", f"{seller_name} {note}".strip(), actor)
    return unit
