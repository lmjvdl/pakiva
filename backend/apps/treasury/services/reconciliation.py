from django.db import transaction

from apps.accounting.models import JournalLine
from apps.accounts.models import User
from apps.common.exceptions import DomainError
from apps.treasury import messages
from apps.treasury.models import BankAccount, LineReconciliation


@transaction.atomic
def set_reconciled(bank: BankAccount, line_ids: list[int], reconciled: bool, user: User | None) -> int:
    """Mark or unmark journal lines of a bank account as matched with the bank statement."""
    lines = list(JournalLine.objects.filter(pk__in=line_ids, account=bank.account))
    if len(lines) != len(set(line_ids)):
        raise DomainError(messages.RECONCILE_LINE_INVALID)
    if reconciled:
        LineReconciliation.objects.bulk_create(
            [LineReconciliation(line=line, reconciled_by=user) for line in lines], ignore_conflicts=True,
        )
    else:
        LineReconciliation.objects.filter(line__in=lines).delete()
    return len(lines)
