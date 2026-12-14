from collections.abc import Callable

from apps.accounting.models import JournalEntry, PostingFailure
from apps.accounting.posting import purchasing, returns, sales, stock

Rule = Callable[[int], JournalEntry | None]

RULES: dict[tuple[str, str], Rule] = {
    ("order", "paid"): sales.post_order_paid,
    ("order", "cancelled"): sales.post_order_cancelled,
    ("in_store_sale", "sold"): sales.post_in_store_sale,
    ("in_store_sale", "voided"): sales.post_in_store_sale_undo,
    ("order_item", "serials"): sales.post_serial_cost_adjustment,
    ("receipt", "confirmed"): purchasing.post_receipt_confirmed,
    ("return", "refunded"): returns.post_return_refunded,
    ("stock_movement", "posted"): stock.post_stock_movement,
}


def retry_failure(failure: PostingFailure) -> bool:
    """Run the failed rule again; True when the failure is now resolved."""
    rule = RULES.get((failure.source_type, failure.action))
    if rule is None:
        return False
    rule(int(failure.source_id))
    failure.refresh_from_db()
    return failure.resolved_at is not None
