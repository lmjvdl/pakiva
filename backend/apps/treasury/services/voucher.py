from datetime import date

from django.db import transaction

from apps.accounting.models import Account, JournalEntry, Party, PartyKind
from apps.accounting.services.journal import LineInput, post_entry, reverse_entry
from apps.accounts.models import User
from apps.common.exceptions import DomainError
from apps.common.money import percent_of
from apps.treasury import messages
from apps.treasury.models import BankAccount, PosTerminal, Voucher, VoucherKind
from apps.treasury.selectors.balances import account_balance
from apps.treasury.services.money_accounts import is_money_account

RECEIVABLES, PAYABLES, POS_FEE_EXPENSE = "1105", "2101", "6102"
GATEWAY_CLEARING, GATEWAY_FEE_EXPENSE, BNPL_RECEIVABLE = "1104", "6101", "1108"
_LABELS = {VoucherKind.RECEIPT: "دریافت", VoucherKind.PAYMENT: "پرداخت", VoucherKind.TRANSFER: "انتقال وجه"}


def _counter_for(party: Party) -> Account:
    code = {PartyKind.CUSTOMER: RECEIVABLES, PartyKind.SUPPLIER: PAYABLES}.get(party.kind)
    if code is None:
        raise DomainError(messages.VOUCHER_COUNTER_REQUIRED)
    return Account.objects.get(code=code)


def _resolve_counter(counter: Account | None, party: Party | None) -> Account:
    if counter is not None:
        return counter
    if party is None:
        raise DomainError(messages.VOUCHER_COUNTER_REQUIRED)
    return _counter_for(party)


def _validate(amount: int, account: Account) -> None:
    if amount <= 0:
        raise DomainError(messages.VOUCHER_AMOUNT_INVALID)
    if not is_money_account(account):
        raise DomainError(messages.VOUCHER_NOT_MONEY_ACCOUNT)


def _describe(kind: str, description: str, party: Party | None) -> str:
    base = _LABELS.get(kind, "سند خزانه")
    text = f"{base} {party.name}" if party else base
    return f"{text} — {description}" if description else text


@transaction.atomic
def create_voucher(
    *, kind: str, entry_date: date, amount: int, account: Account, counter_account: Account | None = None, party: Party | None = None,
    reference: str = "", description: str = "", user: User | None = None,
) -> Voucher:
    """Record a receipt, payment or transfer and post its journal entry."""
    _validate(amount, account)
    counter = _resolve_counter(counter_account, party)
    if kind == VoucherKind.TRANSFER:
        if counter.pk == account.pk:
            raise DomainError(messages.VOUCHER_SAME_ACCOUNT)
        if not is_money_account(counter):
            raise DomainError(messages.VOUCHER_NOT_MONEY_ACCOUNT)
        party = None
    text = _describe(kind, description, party)
    if kind == VoucherKind.RECEIPT:
        lines = [LineInput(account, debit=amount), LineInput(counter, credit=amount, party=party)]
    else:  # payment and transfer both credit the source account and debit the counter account
        lines = [LineInput(counter, debit=amount, party=party), LineInput(account, credit=amount)]
    entry = post_entry(entry_date=entry_date, description=text, lines=lines, user=user)
    return Voucher.objects.create(
        kind=kind, date=entry_date, amount=amount, account=account, counter_account=counter, party=party,
        reference=reference, description=description, entry=entry, created_by=user,
    )


@transaction.atomic
def settle_pos(*, terminal: PosTerminal, gross: int, entry_date: date, fee: int | None = None, reference: str = "", user: User | None = None) -> Voucher:
    """Move card sales from the POS in-transit account to the bank, taking the fee as an expense."""
    _validate(gross, terminal.account)
    if gross > account_balance(terminal.account):
        raise DomainError(messages.POS_SETTLE_EXCEEDS)
    fee = percent_of(gross, terminal.fee_percent) if fee is None else fee
    if not 0 <= fee < gross:
        raise DomainError(messages.VOUCHER_AMOUNT_INVALID)
    bank: BankAccount = terminal.bank_account
    lines = [LineInput(bank.account, debit=gross - fee)]
    if fee:
        lines.append(LineInput(Account.objects.get(code=POS_FEE_EXPENSE), debit=fee))
    lines.append(LineInput(terminal.account, credit=gross))
    entry = post_entry(entry_date=entry_date, description=f"تسویه کارتخوان {terminal.name}", lines=lines, user=user)
    return Voucher.objects.create(
        kind=VoucherKind.POS_SETTLEMENT, date=entry_date, amount=gross, fee=fee, account=terminal.account, counter_account=bank.account,
        reference=reference, entry=entry, created_by=user,
    )


@transaction.atomic
def settle_gateway(
    *, bank: BankAccount, gross: int, fee: int, entry_date: date, reference: str = "", user: User | None = None, clearing_code: str = GATEWAY_CLEARING,
) -> Voucher:
    """The gateway (or BNPL company) pays out what it collected: its clearing/receivable account down, bank up, fee as expense."""
    clearing = Account.objects.get(code=clearing_code)
    if gross <= 0:
        raise DomainError(messages.VOUCHER_AMOUNT_INVALID)
    if not 0 <= fee < gross:
        raise DomainError(messages.VOUCHER_AMOUNT_INVALID)
    lines = [LineInput(bank.account, debit=gross - fee)]
    if fee:
        lines.append(LineInput(Account.objects.get(code=GATEWAY_FEE_EXPENSE), debit=fee))
    lines.append(LineInput(clearing, credit=gross))
    entry = post_entry(entry_date=entry_date, description="تسویه اقساط اعتباری (BNPL)" if clearing_code == BNPL_RECEIVABLE else "تسویه درگاه پرداخت اینترنتی", lines=lines, user=user)
    return Voucher.objects.create(
        kind=VoucherKind.GATEWAY_SETTLEMENT, date=entry_date, amount=gross, fee=fee, account=clearing, counter_account=bank.account,
        reference=reference, entry=entry, created_by=user,
    )


@transaction.atomic
def reverse_voucher(voucher: Voucher, *, entry_date: date, reason: str, user: User | None = None) -> Voucher:
    voucher = Voucher.objects.select_for_update().get(pk=voucher.pk)
    if voucher.reversal_entry_id is not None:
        raise DomainError(messages.VOUCHER_ALREADY_REVERSED)
    reversal: JournalEntry = reverse_entry(voucher.entry, entry_date=entry_date, reason=reason, user=user)
    voucher.reversal_entry = reversal
    voucher.save(update_fields=["reversal_entry", "updated_at"])
    return voucher
