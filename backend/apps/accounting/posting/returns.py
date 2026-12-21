from django.utils import timezone

from apps.accounting.models import Account, JournalEntry
from apps.accounting.posting.safe import try_post
from apps.accounting.services.journal import LineInput, SourceRef, post_entry
from apps.returns.models import ReturnRequest

RETURNS, REFUNDS_PAYABLE, INVENTORY, COGS = "4102", "2106", "1109", "5101"


def post_return_refunded(request_id: int) -> JournalEntry | None:
    """A customer refund: revenue reversed, a refund payable opened, restocked units back into inventory at cost."""
    source = SourceRef("return", str(request_id), "refunded")

    def build() -> JournalEntry:
        request = ReturnRequest.objects.prefetch_related("items__order_item").get(pk=request_id)
        acc = lambda code: Account.objects.get(code=code)  # noqa: E731
        lines = [LineInput(acc(RETURNS), debit=request.refund_amount), LineInput(acc(REFUNDS_PAYABLE), credit=request.refund_amount)]
        restock_cost = sum(item.restocked_quantity * item.order_item.cost_price for item in request.items.all() if item.order_item)
        if restock_cost:
            lines += [LineInput(acc(INVENTORY), debit=restock_cost), LineInput(acc(COGS), credit=restock_cost)]
        return post_entry(
            entry_date=timezone.localdate(request.refunded_at or timezone.now()), description=f"مرجوعی {request.number}", lines=lines, source=source,
        )

    return try_post(source, build)
