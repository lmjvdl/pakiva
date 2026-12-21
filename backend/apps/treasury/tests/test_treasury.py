from decimal import Decimal

import pytest

from apps.accounting.models import Account
from apps.accounting.selectors.balances import trial_balance
from apps.accounting.selectors.statement import party_balance, party_statement
from apps.common.exceptions import DomainError
from apps.common.money import percent_of
from apps.treasury.models import BankAccount, CashBox, VoucherKind
from apps.treasury.selectors.balances import account_balance
from apps.treasury.selectors.reconciliation import bank_lines, reconciliation_summary
from apps.treasury.services.money_accounts import create_money_account, delete_money_account, update_money_account
from apps.treasury.services.reconciliation import set_reconciled
from apps.treasury.services.voucher import create_voucher, reverse_voucher, settle_pos
from apps.treasury.tests.conftest import DAY


def receipt(account, amount, **extra):
    return create_voucher(kind=VoucherKind.RECEIPT, entry_date=DAY, amount=amount, account=account.account, **extra)


def test_percent_of_rounds_half_up():
    assert percent_of(1001, Decimal("0.50")) == 5
    assert percent_of(1000, Decimal("0.50")) == 5
    assert percent_of(1, Decimal("50")) == 1  # 0.5 -> 1
    assert percent_of(0, Decimal("2")) == 0


def test_money_accounts_get_own_ledger_accounts(cash_box, bank):
    assert cash_box.account.code == "110101" and cash_box.account.parent.code == "1101"
    assert bank.account.code == "110201" and not bank.account.parent.is_postable
    second = create_money_account(CashBox, {"name": "صندوق ۲"})
    assert second.account.code == "110102"


def test_rename_and_deactivate_follow_ledger_account(cash_box):
    update_money_account(cash_box, {"name": "صندوق مرکزی", "is_active": False})
    cash_box.account.refresh_from_db()
    assert cash_box.account.name == "صندوق مرکزی" and cash_box.account.is_active is False


def test_cannot_delete_account_with_turnover(cash_box, customer):
    receipt(cash_box, 100, party=customer)
    with pytest.raises(DomainError):
        delete_money_account(cash_box)


def test_delete_unused_money_account_removes_ledger_account(cash_box):
    code = cash_box.account.code
    delete_money_account(cash_box)
    assert not Account.objects.filter(code=code).exists()


def test_receipt_from_customer_debits_cash_credits_receivable_with_party(cash_box, customer):
    voucher = receipt(cash_box, 5000, party=customer)
    lines = {(line.account.code, line.debit, line.credit) for line in voucher.entry.lines.all()}
    assert lines == {("110101", 5000, 0), ("1105", 0, 5000)}
    assert party_balance(customer) == -5000  # customer paid: owes 5000 less
    assert account_balance(cash_box.account) == 5000


def test_payment_to_supplier_debits_payable(cash_box, supplier):
    receipt(cash_box, 9000, counter_account=Account.objects.get(code="3101"))
    create_voucher(kind=VoucherKind.PAYMENT, entry_date=DAY, amount=4000, account=cash_box.account, party=supplier)
    assert account_balance(cash_box.account) == 5000
    assert party_balance(supplier) == 4000  # we paid, so we owe them 4000 less (debit side)


def test_payment_requires_counter_or_party(cash_box):
    with pytest.raises(DomainError):
        create_voucher(kind=VoucherKind.PAYMENT, entry_date=DAY, amount=1, account=cash_box.account)


def test_expense_payment_with_explicit_account(cash_box, expense):
    receipt(cash_box, 500, counter_account=Account.objects.get(code="3101"))
    create_voucher(kind=VoucherKind.PAYMENT, entry_date=DAY, amount=200, account=cash_box.account, counter_account=expense)
    assert account_balance(expense) == 200


def test_non_money_account_rejected(year, expense):
    with pytest.raises(DomainError):
        create_voucher(kind=VoucherKind.RECEIPT, entry_date=DAY, amount=5, account=expense, counter_account=expense)


@pytest.mark.parametrize("amount", [0, -5])
def test_invalid_amount_rejected(cash_box, customer, amount):
    with pytest.raises(DomainError):
        receipt(cash_box, amount, party=customer)


def test_transfer_between_money_accounts(cash_box, bank):
    receipt(cash_box, 1000, counter_account=Account.objects.get(code="3101"))
    create_voucher(kind=VoucherKind.TRANSFER, entry_date=DAY, amount=600, account=cash_box.account, counter_account=bank.account)
    assert (account_balance(cash_box.account), account_balance(bank.account)) == (400, 600)


def test_transfer_validation(cash_box, bank, expense):
    with pytest.raises(DomainError):
        create_voucher(kind=VoucherKind.TRANSFER, entry_date=DAY, amount=1, account=cash_box.account, counter_account=cash_box.account)
    with pytest.raises(DomainError):
        create_voucher(kind=VoucherKind.TRANSFER, entry_date=DAY, amount=1, account=cash_box.account, counter_account=expense)


def test_reverse_voucher_restores_balances_once(cash_box, customer):
    voucher = receipt(cash_box, 700, party=customer)
    reverse_voucher(voucher, entry_date=DAY, reason="اشتباه")
    assert account_balance(cash_box.account) == 0 and party_balance(customer) == 0
    with pytest.raises(DomainError):
        reverse_voucher(voucher, entry_date=DAY, reason="دوباره")


def test_pos_settlement_splits_fee(pos, bank):
    create_voucher(kind=VoucherKind.RECEIPT, entry_date=DAY, amount=100_000, account=pos.account, counter_account=Account.objects.get(code="4101"))
    voucher = settle_pos(terminal=pos, gross=100_000, entry_date=DAY)
    assert voucher.fee == 500
    assert account_balance(bank.account) == 99_500
    assert account_balance(pos.account) == 0
    assert account_balance(Account.objects.get(code="6102")) == 500


def test_pos_settlement_cannot_exceed_balance_and_custom_fee(pos):
    create_voucher(kind=VoucherKind.RECEIPT, entry_date=DAY, amount=1000, account=pos.account, counter_account=Account.objects.get(code="4101"))
    with pytest.raises(DomainError):
        settle_pos(terminal=pos, gross=1001, entry_date=DAY)
    assert settle_pos(terminal=pos, gross=1000, entry_date=DAY, fee=0).fee == 0


def test_party_statement_running_balance(cash_box, customer, year):
    receipt(cash_box, 300, party=customer)
    receipt(cash_box, 200, party=customer)
    rows = party_statement(customer)
    assert [row.balance for row in rows] == [-300, -500]


def test_books_stay_balanced_after_mixed_vouchers(cash_box, bank, pos, customer, supplier, year):
    receipt(cash_box, 5000, party=customer)
    create_voucher(kind=VoucherKind.TRANSFER, entry_date=DAY, amount=2000, account=cash_box.account, counter_account=bank.account)
    create_voucher(kind=VoucherKind.RECEIPT, entry_date=DAY, amount=3000, account=pos.account, counter_account=Account.objects.get(code="4101"))
    settle_pos(terminal=pos, gross=3000, entry_date=DAY)
    rows = trial_balance(fiscal_year_id=year.pk)
    assert sum(r.debit for r in rows) == sum(r.credit for r in rows)


def test_reconciliation_marks_and_summarises(cash_box, bank):
    receipt(cash_box, 1000, counter_account=Account.objects.get(code="3101"))
    create_voucher(kind=VoucherKind.TRANSFER, entry_date=DAY, amount=600, account=cash_box.account, counter_account=bank.account)
    create_voucher(kind=VoucherKind.TRANSFER, entry_date=DAY, amount=100, account=cash_box.account, counter_account=bank.account)
    first = bank_lines(bank).first()
    assert set_reconciled(bank, [first.pk], True, None) == 1
    assert reconciliation_summary(bank) == {"book_balance": 700, "reconciled_balance": 600, "unreconciled_count": 1}
    set_reconciled(bank, [first.pk], False, None)
    assert reconciliation_summary(bank)["unreconciled_count"] == 2


def test_reconcile_rejects_foreign_lines(cash_box, bank):
    receipt(cash_box, 10, counter_account=Account.objects.get(code="3101"))
    foreign = cash_box.account.lines.first()
    with pytest.raises(DomainError):
        set_reconciled(bank, [foreign.pk], True, None)
    assert BankAccount.objects.count() == 1
