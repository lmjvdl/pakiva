from django.utils import timezone

from apps.accounting.models import Account, JournalEntry
from apps.accounting.posting.safe import try_post
from apps.accounting.services.journal import LineInput, SourceRef, post_entry
from apps.inventory.models import MovementKind, StockMovement

INVENTORY, WASTE, VARIANCE = "1109", "6104", "6105"
_EXPENSE_BY_KIND = {
    MovementKind.DAMAGE: WASTE,
    MovementKind.LOSS: WASTE,
    MovementKind.STOCKTAKE: VARIANCE,
    MovementKind.ADJUSTMENT: VARIANCE,
    MovementKind.MANUAL_EDIT: VARIANCE,
    MovementKind.RECONCILIATION: VARIANCE,
}


def post_stock_movement(movement_id: int) -> JournalEntry | None:
    """Value of damaged, lost or counted-different stock: an expense (or a gain) against inventory."""
    source = SourceRef("stock_movement", str(movement_id), "posted")

    def build() -> JournalEntry | None:
        movement = StockMovement.objects.select_related("product").get(pk=movement_id)
        expense_code = _EXPENSE_BY_KIND.get(movement.kind)
        unit_cost = movement.unit_cost if movement.unit_cost is not None else (movement.product.cost_price if movement.product else 0)
        value = abs(movement.delta) * unit_cost
        if expense_code is None or value == 0:
            return None
        expense, inventory = Account.objects.get(code=expense_code), Account.objects.get(code=INVENTORY)
        lines = [LineInput(expense, debit=value), LineInput(inventory, credit=value)] if movement.delta < 0 else [LineInput(inventory, debit=value), LineInput(expense, credit=value)]
        return post_entry(entry_date=timezone.localdate(movement.created_at), description=f"{movement.get_kind_display()} {movement.product_title} {movement.variant_label}".strip(), lines=lines, source=source)

    return try_post(source, build)


def is_postable_kind(kind: str) -> bool:
    return kind in _EXPENSE_BY_KIND
