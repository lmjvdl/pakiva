from django.utils import timezone

from apps.accounting.models import Account, JournalEntry
from apps.accounting.posting.safe import try_post
from apps.accounting.services.journal import LineInput, SourceRef, post_entry
from apps.accounting.services.party import party_for_supplier
from apps.inventory.models import StockReceipt

INVENTORY, PAYABLES = "1109", "2101"


def post_receipt_confirmed(receipt_id: int) -> JournalEntry | None:
    """Goods received on credit: inventory up, supplier payable up."""
    source = SourceRef("receipt", str(receipt_id), "confirmed")

    def build() -> JournalEntry:
        receipt = StockReceipt.objects.select_related("supplier").prefetch_related("lines").get(pk=receipt_id)
        total = sum(line.quantity * line.unit_cost for line in receipt.lines.all())
        party = party_for_supplier(receipt.supplier) if receipt.supplier else None
        lines = [LineInput(Account.objects.get(code=INVENTORY), debit=total), LineInput(Account.objects.get(code=PAYABLES), credit=total, party=party)]
        return post_entry(
            entry_date=timezone.localdate(receipt.confirmed_at or timezone.now()), description=f"ورود کالا رسید {receipt.number}", lines=lines, source=source,
        )

    return try_post(source, build)
