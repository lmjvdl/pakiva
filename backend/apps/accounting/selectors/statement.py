from dataclasses import dataclass
from datetime import date

from django.db.models import QuerySet, Sum

from apps.accounting.models import JournalLine, Party


@dataclass(frozen=True)
class StatementRow:
    line: JournalLine
    balance: int


def _history(party: Party) -> QuerySet[JournalLine]:
    """A party's lines without the year-end carry-over entries, which would count the same debt twice."""
    return JournalLine.objects.filter(party=party).exclude(entry__source_type="fiscal_year")


def party_balance(party: Party) -> int:
    """Net amount owed BY the party (positive) or TO the party (negative), across every account."""
    totals = _history(party).aggregate(debit=Sum("debit"), credit=Sum("credit"))
    return (totals["debit"] or 0) - (totals["credit"] or 0)


def party_statement(party: Party, *, date_from: date | None = None, date_to: date | None = None) -> list[StatementRow]:
    """Chronological lines of a party with a running balance (debit minus credit)."""
    lines = _history(party).select_related("entry", "account").order_by("entry__date", "entry__number", "id")
    opening = 0
    if date_from is not None:
        before = lines.filter(entry__date__lt=date_from).aggregate(debit=Sum("debit"), credit=Sum("credit"))
        opening = (before["debit"] or 0) - (before["credit"] or 0)
        lines = lines.filter(entry__date__gte=date_from)
    if date_to is not None:
        lines = lines.filter(entry__date__lte=date_to)
    rows, running = [], opening
    for line in lines:
        running += line.debit - line.credit
        rows.append(StatementRow(line=line, balance=running))
    return rows

