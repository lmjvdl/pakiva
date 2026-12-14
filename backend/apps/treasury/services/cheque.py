from datetime import date

from django.db import IntegrityError, transaction

from apps.accounting.models import Account, JournalEntry, Party
from apps.accounting.services.journal import LineInput, SourceRef, post_entry
from apps.accounts.models import User
from apps.common.exceptions import DomainError
from apps.treasury import messages
from apps.treasury.signals import cheque_cleared
from apps.treasury.models import BankAccount, Cheque, ChequeDirection, ChequeEvent, ChequeStatus

RECEIVABLES, NOTES_RECEIVABLE, IN_COLLECTION = "1105", "1106", "1107"
PAYABLES, NOTES_PAYABLE = "2101", "2102"

S = ChequeStatus
ALLOWED: dict[str, set[str]] = {
    S.IN_HAND: {S.DEPOSITED, S.ENDORSED, S.RETURNED},
    S.DEPOSITED: {S.CLEARED, S.BOUNCED},
    S.BOUNCED: {S.IN_HAND},
    S.ISSUED: {S.PAID, S.CANCELLED},
}


def _acc(code: str) -> Account:
    return Account.objects.get(code=code)


def _book(cheque: Cheque, to_status: str, entry_date: date, lines: list[LineInput], note: str, user: User | None) -> Cheque:
    """Record the transition and its journal entry together."""
    event = ChequeEvent(cheque=cheque, from_status=cheque.status, to_status=to_status, date=entry_date, note=note, created_by=user)
    entry: JournalEntry = post_entry(
        entry_date=entry_date, description=f"{cheque.get_kind_display()} {cheque.number} — {ChequeStatus(to_status).label}", lines=lines,
        source=SourceRef("cheque", str(cheque.pk), f"{to_status}:{cheque.events.count() + 1}"), user=user,
    )
    event.entry = entry
    event.save()
    cheque.status = to_status
    cheque.save(update_fields=["status", "bank_account", "endorsed_to", "updated_at"])
    return cheque


def _lock(cheque: Cheque) -> Cheque:
    return Cheque.objects.select_for_update(of=("self",)).select_related("party", "counter_account", "bank_account").get(pk=cheque.pk)


def _require(cheque: Cheque, to_status: str) -> None:
    if to_status not in ALLOWED.get(cheque.status, set()):
        raise DomainError(messages.CHEQUE_TRANSITION_INVALID)


def _check_unique_sayad(sayad_id: str, direction: str) -> None:
    if sayad_id and Cheque.objects.filter(direction=direction, sayad_id=sayad_id).exists():
        raise DomainError(messages.CHEQUE_DUPLICATE)


@transaction.atomic
def receive_cheque(
    *, party: Party, amount: int, entry_date: date, due_date: date, number: str, kind: str = "cheque", sayad_id: str = "", bank_name: str = "",
    holder_name: str = "", counter_account: Account | None = None, description: str = "", user: User | None = None,
) -> Cheque:
    """A customer hands over a cheque/note: notes receivable up, what the customer owed (or installments) down."""
    if amount <= 0:
        raise DomainError(messages.VOUCHER_AMOUNT_INVALID)
    _check_unique_sayad(sayad_id, ChequeDirection.RECEIVED)
    counter = counter_account or _acc(RECEIVABLES)
    try:
        cheque = Cheque.objects.create(
            direction=ChequeDirection.RECEIVED, kind=kind, status=S.IN_HAND, number=number, sayad_id=sayad_id, bank_name=bank_name, holder_name=holder_name,
            party=party, amount=amount, issue_date=entry_date, due_date=due_date, counter_account=counter, description=description, created_by=user,
        )
    except IntegrityError as error:
        raise DomainError(messages.CHEQUE_DUPLICATE) from error
    lines = [LineInput(_acc(NOTES_RECEIVABLE), debit=amount, party=party), LineInput(counter, credit=amount, party=party)]
    entry = post_entry(entry_date=entry_date, description=f"دریافت {cheque.get_kind_display()} {number}", lines=lines, source=SourceRef("cheque", str(cheque.pk), "received:0"), user=user)
    ChequeEvent.objects.create(cheque=cheque, from_status="", to_status=S.IN_HAND, date=entry_date, entry=entry, created_by=user)
    return cheque


@transaction.atomic
def issue_cheque(
    *, party: Party, bank: BankAccount, amount: int, entry_date: date, due_date: date, number: str, kind: str = "cheque", sayad_id: str = "",
    description: str = "", user: User | None = None,
) -> Cheque:
    """The shop gives a supplier a cheque: payable to the supplier down, notes payable up."""
    if amount <= 0:
        raise DomainError(messages.VOUCHER_AMOUNT_INVALID)
    _check_unique_sayad(sayad_id, ChequeDirection.ISSUED)
    try:
        cheque = Cheque.objects.create(
            direction=ChequeDirection.ISSUED, kind=kind, status=S.ISSUED, number=number, sayad_id=sayad_id, bank_name=bank.bank_name, holder_name=party.name,
            party=party, amount=amount, issue_date=entry_date, due_date=due_date, bank_account=bank, counter_account=_acc(PAYABLES), description=description, created_by=user,
        )
    except IntegrityError as error:
        raise DomainError(messages.CHEQUE_DUPLICATE) from error
    lines = [LineInput(_acc(PAYABLES), debit=amount, party=party), LineInput(_acc(NOTES_PAYABLE), credit=amount, party=party)]
    entry = post_entry(entry_date=entry_date, description=f"صدور {cheque.get_kind_display()} {number}", lines=lines, source=SourceRef("cheque", str(cheque.pk), "issued:0"), user=user)
    ChequeEvent.objects.create(cheque=cheque, from_status="", to_status=S.ISSUED, date=entry_date, entry=entry, created_by=user)
    return cheque


@transaction.atomic
def deposit(cheque: Cheque, *, bank: BankAccount, entry_date: date, user: User | None = None) -> Cheque:
    cheque = _lock(cheque)
    _require(cheque, S.DEPOSITED)
    cheque.bank_account = bank
    return _book(cheque, S.DEPOSITED, entry_date, [LineInput(_acc(IN_COLLECTION), debit=cheque.amount, party=cheque.party), LineInput(_acc(NOTES_RECEIVABLE), credit=cheque.amount, party=cheque.party)], "", user)


@transaction.atomic
def clear(cheque: Cheque, *, entry_date: date, user: User | None = None) -> Cheque:
    cheque = _lock(cheque)
    _require(cheque, S.CLEARED)
    lines = [LineInput(cheque.bank_account.account, debit=cheque.amount), LineInput(_acc(IN_COLLECTION), credit=cheque.amount, party=cheque.party)]
    booked = _book(cheque, S.CLEARED, entry_date, lines, "", user)
    cheque_cleared.send(sender=Cheque, cheque_id=booked.pk, entry_date=entry_date)
    return booked


@transaction.atomic
def bounce(cheque: Cheque, *, entry_date: date, note: str = "", user: User | None = None) -> Cheque:
    """The bank returned it unpaid: the customer owes the original amount again."""
    cheque = _lock(cheque)
    _require(cheque, S.BOUNCED)
    lines = [LineInput(cheque.counter_account, debit=cheque.amount, party=cheque.party), LineInput(_acc(IN_COLLECTION), credit=cheque.amount, party=cheque.party)]
    return _book(cheque, S.BOUNCED, entry_date, lines, note, user)


@transaction.atomic
def take_back(cheque: Cheque, *, entry_date: date, user: User | None = None) -> Cheque:
    """A bounced cheque is back in hand to be presented again: the customer's debt becomes a note again."""
    cheque = _lock(cheque)
    _require(cheque, S.IN_HAND)
    lines = [LineInput(_acc(NOTES_RECEIVABLE), debit=cheque.amount, party=cheque.party), LineInput(cheque.counter_account, credit=cheque.amount, party=cheque.party)]
    return _book(cheque, S.IN_HAND, entry_date, lines, "", user)


@transaction.atomic
def endorse(cheque: Cheque, *, to: Party, entry_date: date, user: User | None = None) -> Cheque:
    """Pass the cheque on to a supplier as payment: what we owe them goes down, the note leaves our hands."""
    cheque = _lock(cheque)
    _require(cheque, S.ENDORSED)
    cheque.endorsed_to = to
    lines = [LineInput(_acc(PAYABLES), debit=cheque.amount, party=to), LineInput(_acc(NOTES_RECEIVABLE), credit=cheque.amount, party=cheque.party)]
    return _book(cheque, S.ENDORSED, entry_date, lines, "", user)


@transaction.atomic
def return_to_customer(cheque: Cheque, *, entry_date: date, user: User | None = None) -> Cheque:
    """Give the cheque back to the customer (e.g. replaced by cash): the original debt returns."""
    cheque = _lock(cheque)
    _require(cheque, S.RETURNED)
    lines = [LineInput(cheque.counter_account, debit=cheque.amount, party=cheque.party), LineInput(_acc(NOTES_RECEIVABLE), credit=cheque.amount, party=cheque.party)]
    return _book(cheque, S.RETURNED, entry_date, lines, "", user)


@transaction.atomic
def pay_issued(cheque: Cheque, *, entry_date: date, user: User | None = None) -> Cheque:
    cheque = _lock(cheque)
    _require(cheque, S.PAID)
    lines = [LineInput(_acc(NOTES_PAYABLE), debit=cheque.amount, party=cheque.party), LineInput(cheque.bank_account.account, credit=cheque.amount)]
    return _book(cheque, S.PAID, entry_date, lines, "", user)


@transaction.atomic
def cancel_issued(cheque: Cheque, *, entry_date: date, user: User | None = None) -> Cheque:
    cheque = _lock(cheque)
    _require(cheque, S.CANCELLED)
    lines = [LineInput(_acc(NOTES_PAYABLE), debit=cheque.amount, party=cheque.party), LineInput(_acc(PAYABLES), credit=cheque.amount, party=cheque.party)]
    return _book(cheque, S.CANCELLED, entry_date, lines, "", user)
