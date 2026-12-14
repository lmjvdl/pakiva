from datetime import date

from django.db import transaction

from apps.accounting.models import Account
from apps.accounting.services.journal import LineInput, post_entry
from apps.accounts.models import User
from apps.common.exceptions import DomainError
from apps.common.money import percent_of
from apps.installments import messages
from apps.installments.models import ContractStatus, Installment, InstallmentContract, InstallmentPayment, InstallmentStatus
from apps.installments.services.schedule import late_fee

RECEIVABLES, UNEARNED, EARNED, LATE_FEE_INCOME = "1105", "2104", "4103", "4104"


def _acc(code: str) -> Account:
    return Account.objects.get(code=code)


def _locked(contract: InstallmentContract) -> InstallmentContract:
    contract = InstallmentContract.objects.select_for_update(of=("self",)).select_related("party").get(pk=contract.pk)
    if contract.status != ContractStatus.ACTIVE:
        raise DomainError(messages.CONTRACT_NOT_ACTIVE)
    return contract


def _open_installments(contract: InstallmentContract) -> list[Installment]:
    return list(Installment.objects.select_for_update().filter(contract=contract).exclude(status=InstallmentStatus.PAID).order_by("number"))


def _profit_target(installment: Installment, paid_after: int) -> int:
    """Profit earned once `paid_after` of the installment is paid: proportional, rounded half up, exact at full payment."""
    return (installment.profit_part * paid_after * 2 + installment.amount) // (2 * installment.amount)


def assessable_late_fee(contract: InstallmentContract, as_of: date) -> int:
    """Total late fee the contract may charge as of a date, minus what was already charged."""
    from datetime import timedelta

    total = 0
    for item in contract.installments.exclude(status=InstallmentStatus.PAID):
        days = (as_of - (item.due_date + timedelta(days=contract.grace_days))).days
        total += late_fee(item.remaining, days, contract.late_monthly_percent, contract.late_cap_percent)
    return max(0, total - contract.late_fees_charged)


def _apply(contract: InstallmentContract, amount: int, entry_date: date, kind: str, *, voucher=None, cheque=None, only: Installment | None = None) -> int:
    """Spread `amount` over the open installments (oldest first) and book the earned profit. Returns the recognised profit."""
    recognised = 0
    pool = [only] if only is not None else _open_installments(contract)
    left = amount
    for item in pool:
        if left <= 0:
            break
        slice_amount = min(left, item.remaining)
        if slice_amount <= 0:
            continue
        paid_after = item.paid_amount + slice_amount
        delta = _profit_target(item, paid_after) - item.profit_recognized
        item.paid_amount, item.profit_recognized = paid_after, item.profit_recognized + delta
        item.status = InstallmentStatus.PAID if paid_after == item.amount else InstallmentStatus.PARTIAL
        item.paid_at = entry_date if item.status == InstallmentStatus.PAID else item.paid_at
        item.save(update_fields=["paid_amount", "profit_recognized", "status", "paid_at"])
        InstallmentPayment.objects.create(installment=item, amount=slice_amount, date=entry_date, kind=kind, voucher=voucher, cheque=cheque, profit_recognized=delta)
        recognised += delta
        left -= slice_amount
    if left > 0:
        raise DomainError(messages.PAYMENT_EXCEEDS)
    if recognised:
        post_entry(
            entry_date=entry_date, description=f"سود تحقق‌یافته قرارداد {contract.number}",
            lines=[LineInput(_acc(UNEARNED), debit=recognised), LineInput(_acc(EARNED), credit=recognised)],
        )
    if not Installment.objects.filter(contract=contract).exclude(status=InstallmentStatus.PAID).exists():
        contract.status = ContractStatus.SETTLED
        contract.save(update_fields=["status", "updated_at"])
    return recognised


@transaction.atomic
def collect(
    contract: InstallmentContract, *, amount: int, entry_date: date, account: Account, late_fee_amount: int = 0, reference: str = "", user: User | None = None,
) -> InstallmentContract:
    """Receive money for the contract: `late_fee_amount` of it pays a late fee, the rest pays installments oldest first."""
    from apps.treasury.models import VoucherKind
    from apps.treasury.services.voucher import create_voucher

    contract = _locked(contract)
    if amount <= 0 or not 0 <= late_fee_amount <= amount:
        raise DomainError(messages.PAYMENT_INVALID)
    if late_fee_amount > assessable_late_fee(contract, entry_date):
        raise DomainError(messages.LATE_FEE_EXCEEDS)
    voucher = create_voucher(
        kind=VoucherKind.RECEIPT, entry_date=entry_date, amount=amount, account=account, party=contract.party, reference=reference,
        description=f"قسط قرارداد {contract.number}", user=user,
    )
    if late_fee_amount:
        post_entry(
            entry_date=entry_date, description=f"جریمه دیرکرد قرارداد {contract.number}",
            lines=[LineInput(_acc(RECEIVABLES), debit=late_fee_amount, party=contract.party), LineInput(_acc(LATE_FEE_INCOME), credit=late_fee_amount)], user=user,
        )
        contract.late_fees_charged += late_fee_amount
        contract.save(update_fields=["late_fees_charged", "updated_at"])
    _apply(contract, amount - late_fee_amount, entry_date, "voucher", voucher=voucher)
    return contract


def early_settlement_quote(contract: InstallmentContract) -> dict[str, int]:
    """What the customer owes to close the contract now, and the discount on the profit that is not yet earned."""
    open_items = contract.installments.exclude(status=InstallmentStatus.PAID)
    remaining = sum(item.remaining for item in open_items)
    unearned = sum(item.profit_part - item.profit_recognized for item in open_items)
    discount = percent_of(unearned, contract.early_discount_percent)
    return {"remaining": remaining, "unearned_profit": unearned, "discount": discount, "payable": remaining - discount}


@transaction.atomic
def settle_early(contract: InstallmentContract, *, entry_date: date, account: Account, reference: str = "", user: User | None = None) -> InstallmentContract:
    """Close the contract now: the customer pays the remainder minus the discount; the discount comes out of the unearned profit."""
    from apps.treasury.models import VoucherKind
    from apps.treasury.services.voucher import create_voucher

    contract = _locked(contract)
    quote = early_settlement_quote(contract)
    if quote["payable"] > 0:
        voucher = create_voucher(
            kind=VoucherKind.RECEIPT, entry_date=entry_date, amount=quote["payable"], account=account, party=contract.party, reference=reference,
            description=f"تسویه زودتر قرارداد {contract.number}", user=user,
        )
    else:
        voucher = None
    if quote["discount"]:
        post_entry(
            entry_date=entry_date, description=f"تخفیف تسویه زودتر {contract.number}",
            lines=[LineInput(_acc(UNEARNED), debit=quote["discount"]), LineInput(_acc(RECEIVABLES), credit=quote["discount"], party=contract.party)], user=user,
        )
    _settle_all(contract, entry_date, quote["discount"], voucher)
    return contract


def _settle_all(contract: InstallmentContract, entry_date: date, discount: int, voucher) -> None:
    """Mark every open installment paid; the discount lowers the profit that gets earned."""
    recognised = 0
    for item in _open_installments(contract):
        earned = item.profit_part - item.profit_recognized
        InstallmentPayment.objects.create(installment=item, amount=item.remaining, date=entry_date, kind="early_settlement", voucher=voucher, profit_recognized=earned)
        recognised += earned
        item.paid_amount, item.profit_recognized, item.status, item.paid_at = item.amount, item.profit_part, InstallmentStatus.PAID, entry_date
        item.save(update_fields=["paid_amount", "profit_recognized", "status", "paid_at"])
    earned_profit = recognised - discount
    if earned_profit:
        post_entry(
            entry_date=entry_date, description=f"سود تحقق‌یافته قرارداد {contract.number}",
            lines=[LineInput(_acc(UNEARNED), debit=earned_profit), LineInput(_acc(EARNED), credit=earned_profit)],
        )
    contract.status = ContractStatus.SETTLED
    contract.save(update_fields=["status", "updated_at"])


@transaction.atomic
def apply_cleared_cheque(cheque_id: int, entry_date: date) -> None:
    """A cheque linked to installments cleared at the bank: those installments are paid (the cash entry came from the cheque flow)."""
    from apps.treasury.models import Cheque

    cheque = Cheque.objects.get(pk=cheque_id)
    contracts = InstallmentContract.objects.filter(installments__cheque=cheque).distinct()
    for contract in contracts:
        contract = _locked(contract)
        for item in list(Installment.objects.select_for_update().filter(contract=contract, cheque=cheque).exclude(status=InstallmentStatus.PAID)):
            _apply(contract, item.remaining, entry_date, "cheque", cheque=cheque, only=item)


def link_cheque(installment: Installment, cheque_id: int) -> Installment:
    """Tie a received cheque to the installment it pays (it counts as paid when the cheque clears)."""
    from apps.treasury.models import Cheque, ChequeDirection

    cheque = Cheque.objects.filter(pk=cheque_id, direction=ChequeDirection.RECEIVED, party=installment.contract.party).first()
    if cheque is None or cheque.amount != installment.amount or installment.status == InstallmentStatus.PAID:
        raise DomainError(messages.CHEQUE_LINK_INVALID)
    installment.cheque = cheque
    installment.save(update_fields=["cheque"])
    return installment
