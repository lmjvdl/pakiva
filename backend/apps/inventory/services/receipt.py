import secrets
from typing import Any

from django.db import transaction
from django.utils import timezone

from apps.accounting.posting.purchasing import post_receipt_confirmed
from apps.accounts.models import User
from apps.catalog.models import Product
from apps.common.exceptions import DomainError
from apps.inventory import messages
from apps.inventory.models import MovementKind, ReceiptStatus, StockReceipt, StockReceiptLine
from apps.inventory.services.stock import change_stock
from apps.inventory.services.units import clean_serials, receive_units


def _new_number() -> str:
    while True:
        number = f"RC{secrets.randbelow(10**7):07d}"
        if not StockReceipt.objects.filter(number=number).exists():
            return number


def _write_lines(receipt: StockReceipt, lines: list[dict[str, Any]]) -> None:
    receipt.lines.all().delete()
    StockReceiptLine.objects.bulk_create(
        StockReceiptLine(receipt=receipt, product=row["product"], variant=row.get("variant"), quantity=row["quantity"], unit_cost=row["unit_cost"], serials=row.get("serials", []))
        for row in lines
    )


def _ensure_draft(receipt: StockReceipt) -> None:
    if receipt.status != ReceiptStatus.DRAFT:
        raise DomainError(messages.RECEIPT_ONLY_DRAFT)


@transaction.atomic
def create_receipt(data: dict[str, Any], lines: list[dict[str, Any]], user: User | None) -> StockReceipt:
    """Create a draft receipt; nothing changes in stock until it is confirmed."""
    receipt = StockReceipt.objects.create(number=_new_number(), created_by=user, **data)
    _write_lines(receipt, lines)
    return receipt


@transaction.atomic
def update_receipt(receipt: StockReceipt, data: dict[str, Any], lines: list[dict[str, Any]] | None) -> StockReceipt:
    """Edit a draft receipt (header fields and, when given, the whole list of lines)."""
    receipt = StockReceipt.objects.select_for_update().get(pk=receipt.pk)
    _ensure_draft(receipt)
    for field, value in data.items():
        setattr(receipt, field, value)
    receipt.save()
    if lines is not None:
        _write_lines(receipt, lines)
    return receipt


@transaction.atomic
def delete_receipt(receipt: StockReceipt) -> None:
    receipt = StockReceipt.objects.select_for_update().get(pk=receipt.pk)
    _ensure_draft(receipt)
    receipt.delete()


def weighted_average_cost(stock: int, cost: int, quantity: int, unit_cost: int) -> int:
    """Moving-average purchase price after receiving `quantity` units at `unit_cost` on top of `stock` units at `cost`."""
    total = stock + quantity
    return round((stock * cost + quantity * unit_cost) / total) if total else unit_cost


@transaction.atomic
def confirm_receipt(receipt: StockReceipt, user: User | None) -> StockReceipt:
    """Add every line to stock and move each product's purchase price to the weighted average."""
    receipt = StockReceipt.objects.select_for_update().get(pk=receipt.pk)
    _ensure_draft(receipt)
    lines = list(receipt.lines.select_related("product", "variant"))
    if not lines:
        raise DomainError(messages.RECEIPT_EMPTY)
    for line in lines:
        if line.product.tracks_serials:
            clean_serials(line.serials, expected=line.quantity)
    for line in lines:
        product = Product.objects.select_for_update().get(pk=line.product_id)
        base_unit_cost = max(0, line.unit_cost - (line.variant.cost_delta if line.variant else 0))
        new_cost = weighted_average_cost(product.stock, product.cost_price, line.quantity, base_unit_cost)
        change_stock(
            product_id=product.pk, variant_id=line.variant_id, delta=line.quantity, kind=MovementKind.RECEIPT, actor=user,
            reference=receipt.number, unit_cost=line.unit_cost, note=receipt.supplier.name if receipt.supplier else "",
        )
        Product.objects.filter(pk=product.pk).update(cost_price=new_cost)
        if product.tracks_serials:
            receive_units(product=product, variant_id=line.variant_id, serials=line.serials, unit_cost=line.unit_cost, receipt=receipt, actor=user)
    receipt.status, receipt.confirmed_at = ReceiptStatus.CONFIRMED, timezone.now()
    receipt.save(update_fields=["status", "confirmed_at", "updated_at"])
    post_receipt_confirmed(receipt.pk)
    return receipt
