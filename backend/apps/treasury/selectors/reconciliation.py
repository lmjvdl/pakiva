from django.db.models import QuerySet, Sum

from apps.accounting.models import JournalLine
from apps.treasury.models import BankAccount


def bank_lines(bank: BankAccount, *, reconciled: bool | None = None) -> QuerySet[JournalLine]:
    """Journal lines of a bank account, optionally only matched or only unmatched ones."""
    lines = JournalLine.objects.filter(account=bank.account).select_related("entry", "reconciliation").order_by("entry__date", "entry__number", "id")
    if reconciled is True:
        lines = lines.filter(reconciliation__isnull=False)
    elif reconciled is False:
        lines = lines.filter(reconciliation__isnull=True)
    return lines


def reconciliation_summary(bank: BankAccount) -> dict[str, int]:
    """Book balance, balance of matched lines (should equal the statement) and the count still unmatched."""
    def net(queryset: QuerySet[JournalLine]) -> int:
        totals = queryset.aggregate(debit=Sum("debit"), credit=Sum("credit"))
        return (totals["debit"] or 0) - (totals["credit"] or 0)

    return {
        "book_balance": net(bank_lines(bank)),
        "reconciled_balance": net(bank_lines(bank, reconciled=True)),
        "unreconciled_count": bank_lines(bank, reconciled=False).count(),
    }
