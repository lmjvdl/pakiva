from django.db import transaction
from django.db.models import Sum

from apps.accounting import messages
from apps.accounting.models import Account, AccountKind, FiscalYear, JournalLine, Party
from apps.accounting.services.journal import LineInput, SourceRef, post_entry
from apps.accounts.models import User
from apps.common.exceptions import DomainError

RETAINED_EARNINGS = "3102"
TEMPORARY_KINDS = (AccountKind.REVENUE, AccountKind.COST, AccountKind.EXPENSE)


def _signed(debit: int | None, credit: int | None) -> int:
    return (debit or 0) - (credit or 0)


def _closing_lines(year: FiscalYear) -> list[LineInput]:
    """Zero every revenue, cost and expense account; the net result moves to retained earnings."""
    totals = JournalLine.objects.filter(entry__fiscal_year=year, account__kind__in=TEMPORARY_KINDS).values("account_id").annotate(debit=Sum("debit"), credit=Sum("credit"))
    accounts = {a.pk: a for a in Account.objects.filter(pk__in=[t["account_id"] for t in totals])}
    lines: list[LineInput] = []
    profit_effect = 0
    for row in totals:
        net = _signed(row["debit"], row["credit"])
        if net == 0:
            continue
        lines.append(LineInput(accounts[row["account_id"]], debit=-net if net < 0 else 0, credit=net if net > 0 else 0))
        profit_effect += net
    if profit_effect != 0:
        retained = Account.objects.get(code=RETAINED_EARNINGS)
        lines.append(LineInput(retained, debit=profit_effect if profit_effect > 0 else 0, credit=-profit_effect if profit_effect < 0 else 0))
    return lines


def _opening_lines(year: FiscalYear) -> list[LineInput]:
    """Carry every asset, liability and equity balance (per party where there is one) into the next year."""
    totals = (
        JournalLine.objects.filter(entry__fiscal_year=year).exclude(account__kind__in=TEMPORARY_KINDS)
        .values("account_id", "party_id").annotate(debit=Sum("debit"), credit=Sum("credit"))
    )
    accounts = {a.pk: a for a in Account.objects.filter(pk__in=[t["account_id"] for t in totals])}
    parties = {p.pk: p for p in Party.objects.filter(pk__in=[t["party_id"] for t in totals if t["party_id"]])}
    lines = []
    for row in totals:
        net = _signed(row["debit"], row["credit"])
        if net == 0:
            continue
        party = parties.get(row["party_id"])
        lines.append(LineInput(accounts[row["account_id"]], debit=net if net > 0 else 0, credit=-net if net < 0 else 0, party=party))
    return lines


@transaction.atomic
def close_fiscal_year(year: FiscalYear, *, user: User | None = None) -> FiscalYear:
    """Close the year: temporary accounts into retained earnings, balances carried to the next year, then the year is sealed."""
    year = FiscalYear.objects.select_for_update().get(pk=year.pk)
    if year.is_closed:
        raise DomainError(messages.YEAR_ALREADY_CLOSED)
    following = FiscalYear.objects.filter(year=year.year + 1).first()
    if following is None:
        raise DomainError(messages.YEAR_CLOSE_NEEDS_NEXT)
    if following.is_closed:
        raise DomainError(messages.YEAR_NEXT_CLOSED)
    closing = _closing_lines(year)
    if closing:
        post_entry(entry_date=year.end_date, description=f"سند اختتامیه سال {year.year}", lines=closing, source=SourceRef("fiscal_year", str(year.pk), "close"), user=user)
    opening = _opening_lines(year)
    if opening:
        post_entry(entry_date=following.start_date, description=f"سند افتتاحیه سال {following.year}", lines=opening, source=SourceRef("fiscal_year", str(year.pk), "open"), user=user)
    year.is_closed = True
    year.save(update_fields=["is_closed", "updated_at"])
    return year

