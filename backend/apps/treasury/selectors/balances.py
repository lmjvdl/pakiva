from django.db.models import Sum

from apps.accounting.models import Account, JournalLine


def account_balance(account: Account) -> int:
    """Net debit-minus-credit of an account over all time (positive = money held, for cash/bank/POS)."""
    totals = JournalLine.objects.filter(account=account).aggregate(debit=Sum("debit"), credit=Sum("credit"))
    return (totals["debit"] or 0) - (totals["credit"] or 0)
