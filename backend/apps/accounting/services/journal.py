from dataclasses import dataclass
from datetime import date

from django.db import transaction

from apps.accounting import messages
from apps.accounts.models import User
from apps.accounting.models import Account, FiscalYear, Party, JournalEntry, JournalLine
from apps.common.exceptions import DomainError


@dataclass(frozen=True)
class LineInput:
    """One leg of an entry to post; exactly one of `debit` / `credit` is positive (Toman)."""

    account: Account
    debit: int = 0
    credit: int = 0
    description: str = ""
    party: Party | None = None


@dataclass(frozen=True)
class SourceRef:
    """The business event an entry comes from; one entry per (type, id, action)."""

    type: str
    id: str
    action: str


def _validate_lines(lines: list[LineInput]) -> int:
    if len(lines) < 2:
        raise DomainError(messages.ENTRY_TOO_FEW_LINES)
    for line in lines:
        one_sided = (line.debit > 0 and line.credit == 0) or (line.credit > 0 and line.debit == 0)
        if not one_sided:
            raise DomainError(messages.ENTRY_LINE_INVALID)
        if not line.account.is_postable:
            raise DomainError(messages.ENTRY_ACCOUNT_NOT_POSTABLE)
        if not line.account.is_active:
            raise DomainError(messages.ENTRY_ACCOUNT_INACTIVE)
    debit_total = sum(line.debit for line in lines)
    if debit_total != sum(line.credit for line in lines):
        raise DomainError(messages.ENTRY_UNBALANCED)
    return debit_total


def _lock_year(entry_date: date) -> FiscalYear:
    """Select and row-lock the open fiscal year of `entry_date` (the lock serializes numbering)."""
    year = FiscalYear.objects.select_for_update().filter(start_date__lte=entry_date, end_date__gte=entry_date).first()
    if year is None:
        raise DomainError(messages.ENTRY_NO_FISCAL_YEAR)
    if year.is_closed:
        raise DomainError(messages.ENTRY_YEAR_CLOSED)
    if year.locked_until and entry_date <= year.locked_until:
        raise DomainError(messages.ENTRY_PERIOD_LOCKED)
    return year


@transaction.atomic
def post_entry(
    *, entry_date: date, description: str, lines: list[LineInput], source: SourceRef | None = None,
    user: User | None = None, reversal_of: JournalEntry | None = None,
) -> JournalEntry:
    """The only way to create a journal entry. Idempotent per `source`: a repeat returns the existing entry."""
    if source is not None:
        existing = JournalEntry.objects.filter(source_type=source.type, source_id=source.id, action=source.action).first()
        if existing is not None:
            return existing
    total = _validate_lines(lines)
    year = _lock_year(entry_date)
    year.last_number += 1
    year.save(update_fields=["last_number", "updated_at"])
    entry = JournalEntry.objects.create(
        fiscal_year=year, number=year.last_number, date=entry_date, description=description, total=total,
        source_type=source.type if source else "", source_id=source.id if source else "", action=source.action if source else "",
        reversal_of=reversal_of, created_by=user,
    )
    JournalLine.objects.bulk_create(
        JournalLine(entry=entry, account=line.account, debit=line.debit, credit=line.credit, description=line.description, party=line.party) for line in lines
    )
    return entry


@transaction.atomic
def reverse_entry(entry: JournalEntry, *, entry_date: date, reason: str, user: User | None = None) -> JournalEntry:
    """Post the mirror of `entry` (debits and credits swapped); the original stays untouched."""
    entry = JournalEntry.objects.select_for_update().get(pk=entry.pk)
    if entry.reversal_of_id is not None:
        raise DomainError(messages.ENTRY_IS_REVERSAL)
    if JournalEntry.objects.filter(reversal_of=entry).exists():
        raise DomainError(messages.ENTRY_ALREADY_REVERSED)
    mirrored = [
        LineInput(account=line.account, debit=line.credit, credit=line.debit, description=line.description, party=line.party)
        for line in entry.lines.select_related("account", "party")
    ]
    return post_entry(
        entry_date=entry_date, description=f"{reason} (برگشت سند {entry.number})", lines=mirrored, user=user, reversal_of=entry,
    )
