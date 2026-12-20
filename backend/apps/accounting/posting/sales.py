from django.utils import timezone

from apps.accounting.models import Account, JournalEntry
from apps.accounting.posting.safe import resolve_failures, try_post
from apps.accounting.services.journal import LineInput, SourceRef, post_entry, reverse_entry
from apps.accounting.services.tax import vat_of_sale
from apps.accounting import messages
from apps.common.exceptions import DomainError
from apps.inventory.models import InStoreSale
from apps.orders.models import Order

GATEWAY_CLEARING, INVENTORY, SALES_DISCOUNT_RETURNS = "1104", "1109", "4102"
VAT_PAYABLE, SALES, OTHER_INCOME, COGS = "2103", "4101", "4105", "5101"


def _acc(code: str) -> Account:
    return Account.objects.get(code=code)


def _order_lines(order: Order) -> list[LineInput]:
    goods = order.items_total + order.insurance_total
    shipping_income = order.total - (goods - order.discount_amount)
    if shipping_income < 0:
        raise DomainError(messages.POSTING_ORDER_MISMATCH)
    vat = vat_of_sale(goods - order.discount_amount)
    cost = sum(item.quantity * item.cost_price for item in order.items.all())
    lines = [LineInput(_acc(GATEWAY_CLEARING), debit=order.total)]
    if order.discount_amount:
        lines.append(LineInput(_acc(SALES_DISCOUNT_RETURNS), debit=order.discount_amount))
    lines.append(LineInput(_acc(SALES), credit=goods - vat))
    if vat:
        lines.append(LineInput(_acc(VAT_PAYABLE), credit=vat))
    if shipping_income:
        lines.append(LineInput(_acc(OTHER_INCOME), credit=shipping_income))
    if cost:
        lines += [LineInput(_acc(COGS), debit=cost), LineInput(_acc(INVENTORY), credit=cost)]
    return lines


def post_order_paid(order_id: int) -> JournalEntry | None:
    """Sale of a paid online order: money waits in the gateway clearing account until the gateway settles."""
    source = SourceRef("order", str(order_id), "paid")

    def build() -> JournalEntry:
        order = Order.objects.prefetch_related("items").get(pk=order_id)
        kind = "فروش حضوری (تحویل از فروشگاه)" if order.shipping_is_pickup else "فروش اینترنتی"
        return post_entry(
            entry_date=timezone.localdate(order.paid_at or timezone.now()), description=f"{kind} سفارش {order.number}",
            lines=_order_lines(order), source=source,
        )

    return try_post(source, build)


def _reverse_source(source_type: str, source_id: str, action: str, reason: str) -> JournalEntry | None:
    original = JournalEntry.objects.filter(source_type=source_type, source_id=source_id, action=action).first()
    if original is None:
        # The original was never booked (its posting failed); once undone there is nothing to book, and a later retry
        # must not create a sale that no longer exists.
        resolve_failures(source_type, source_id, action)
        return None
    if hasattr(original, "reversed_by"):
        return None
    return reverse_entry(original, entry_date=timezone.localdate(), reason=reason)


def post_order_cancelled(order_id: int) -> JournalEntry | None:
    """A paid order is cancelled: mirror its sale entry (revenue, VAT and cost of goods)."""
    source = SourceRef("order", str(order_id), "cancelled")
    return try_post(source, lambda: _reverse_source("order", str(order_id), "paid", "لغو سفارش"))


def _cash_account(sale: InStoreSale) -> Account:
    if sale.payment_account_id:
        return sale.payment_account
    from apps.treasury.models import CashBox

    box = CashBox.objects.filter(is_active=True).select_related("account").first()
    if box is None:
        raise DomainError(messages.POSTING_NO_CASH_BOX)
    return box.account


def post_in_store_sale(sale_id: int) -> JournalEntry | None:
    """Over-the-counter sale: money goes to the chosen cash/bank/POS account (default: first cash box)."""
    source = SourceRef("in_store_sale", str(sale_id), "sold")

    def build() -> JournalEntry:
        sale = InStoreSale.objects.select_related("payment_account").get(pk=sale_id)
        revenue, cost = sale.quantity * sale.unit_price, sale.quantity * sale.cost_price
        vat = vat_of_sale(revenue)
        lines = [LineInput(_cash_account(sale), debit=revenue), LineInput(_acc(SALES), credit=revenue - vat)]
        if vat:
            lines.append(LineInput(_acc(VAT_PAYABLE), credit=vat))
        if cost:
            lines += [LineInput(_acc(COGS), debit=cost), LineInput(_acc(INVENTORY), credit=cost)]
        return post_entry(entry_date=timezone.localdate(sale.sold_at), description=f"فروش حضوری {sale.title}", lines=lines, source=source)

    return try_post(source, build)


def post_in_store_sale_undo(sale_id: int) -> JournalEntry | None:
    source = SourceRef("in_store_sale", str(sale_id), "voided")
    return try_post(source, lambda: _reverse_source("in_store_sale", str(sale_id), "sold", "برگشت فروش حضوری"))


def post_serial_cost_adjustment(order_item_id: int) -> JournalEntry | None:
    """Once every unit of a serial-tracked order line is known, replace the average cost booked at payment with the units' real cost."""
    source = SourceRef("order_item", str(order_item_id), "serials")

    def build() -> JournalEntry | None:
        from apps.inventory.models import StockUnit
        from apps.orders.models import OrderItem

        item = OrderItem.objects.select_related("order").get(pk=order_item_id)
        delta = sum(unit.cost for unit in StockUnit.objects.filter(order_item=item)) - item.quantity * item.cost_price
        if delta == 0:
            return None
        cogs, inventory = _acc(COGS), _acc(INVENTORY)
        lines = [LineInput(cogs, debit=delta), LineInput(inventory, credit=delta)] if delta > 0 else [LineInput(inventory, debit=-delta), LineInput(cogs, credit=-delta)]
        return post_entry(entry_date=timezone.localdate(), description=f"اصلاح بهای تمام‌شده سفارش {item.order.number}", lines=lines, source=source)

    return try_post(source, build)
