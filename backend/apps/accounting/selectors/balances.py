from dataclasses import dataclass
from datetime import date

from django.db.models import Sum

from apps.accounting.models import Account, JournalLine, Nature


@dataclass(frozen=True)
class TrialRow:
    account: Account
    debit: int
    credit: int

    @property
    def balance(self) -> int:
        """Signed in the account's natural direction (positive = normal balance)."""
        net = self.debit - self.credit
        return net if self.account.nature == Nature.DEBIT else -net


def trial_balance(*, fiscal_year_id: int, up_to: date | None = None) -> list[TrialRow]:
    """Per-account debit/credit totals of a fiscal year, accounts with movement only."""
    lines = JournalLine.objects.filter(entry__fiscal_year_id=fiscal_year_id)
    if up_to is not None:
        lines = lines.filter(entry__date__lte=up_to)
    totals = {
        row["account_id"]: row
        for row in lines.values("account_id").annotate(debit=Sum("debit"), credit=Sum("credit"))
    }
    accounts = Account.objects.filter(pk__in=totals).order_by("code")
    return [TrialRow(account, totals[account.pk]["debit"], totals[account.pk]["credit"]) for account in accounts]
