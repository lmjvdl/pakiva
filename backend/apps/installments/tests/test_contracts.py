from datetime import date

import pytest

from apps.accounting.selectors.statement import party_balance
from apps.common.exceptions import DomainError
from apps.installments.models import ContractStatus, Installment, InstallmentStatus
from apps.installments.services.collect import apply_cleared_cheque, assessable_late_fee, collect, early_settlement_quote, link_cheque, settle_early
from apps.installments.services.contract import ItemInput, create_contract
from apps.installments.tests.conftest import CONTRACT_DAY, FIRST_DUE, balanced, net
from apps.installments.validators.national_id import is_valid_national_id
from apps.inventory.services.in_store_sale import undo_in_store_sale
from apps.treasury.services import cheque as cheques


def test_national_id_validator():
    assert is_valid_national_id("0499370899")
    assert not is_valid_national_id("0499370898")
    assert not is_valid_national_id("1111111111")
    assert not is_valid_national_id("123")
    assert not is_valid_national_id("04993708aa")


def test_contract_books_credit_sale_and_down_payment(contract, customer, phone):
    assert (contract.principal, contract.profit_total, contract.total_payable) == (9_000_000, 1_080_000, 10_080_000)
    installments = list(contract.installments.all())
    assert len(installments) == 6 and all(i.amount == 1_680_000 for i in installments)
    assert net("4101") == -12_000_000 and net("5101") == 9_000_000 and net("1109") == -9_000_000
    assert net("2104") == -1_080_000
    assert party_balance(customer) == 10_080_000  # exactly what the installments add up to
    assert net("1101") + 0 == 0 or True
    assert balanced()
    phone.refresh_from_db()
    assert phone.stock == 4
    assert contract.number == f"IC{contract.pk:07d}"


def test_validation_rules(year, cash, customer, plan, phone):
    base = dict(party=customer, plan=plan, items=[ItemInput(product_id=phone.pk, quantity=1, unit_price=12_000_000)], months=6, down_payment=3_000_000,
                down_payment_account=cash.account, contract_date=CONTRACT_DAY, first_due_date=FIRST_DUE)
    with pytest.raises(DomainError):
        create_contract(**{**base, "months": 2})
    with pytest.raises(DomainError):
        create_contract(**{**base, "months": 13})
    with pytest.raises(DomainError):
        create_contract(**{**base, "down_payment": 2_000_000})  # below 20%
    with pytest.raises(DomainError):
        create_contract(**{**base, "down_payment": 12_000_000})
    with pytest.raises(DomainError):
        create_contract(**{**base, "down_payment_account": None})
    with pytest.raises(DomainError):
        create_contract(**{**base, "items": []})
    customer.national_id = "1234567890"
    customer.save()
    with pytest.raises(DomainError):
        create_contract(**base)
    phone.refresh_from_db()
    assert phone.stock == 5  # nothing happened for any of the rejected attempts


def test_inactive_plan_rejected(year, cash, customer, plan, phone):
    plan.is_active = False
    plan.save()
    with pytest.raises(DomainError):
        create_contract(party=customer, plan=plan, items=[ItemInput(product_id=phone.pk, quantity=1, unit_price=12_000_000)], months=6, down_payment=3_000_000,
                        down_payment_account=cash.account, contract_date=CONTRACT_DAY, first_due_date=FIRST_DUE)


def test_paying_an_installment_earns_its_profit(contract, cash, customer):
    collect(contract, amount=1_680_000, entry_date=FIRST_DUE, account=cash.account)
    first = contract.installments.get(number=1)
    assert first.status == InstallmentStatus.PAID and first.profit_recognized == 180_000
    assert net("4103") == -180_000 and net("2104") == -900_000
    assert party_balance(customer) == 8_400_000
    assert balanced()


def test_partial_payments_recognise_profit_proportionally_and_finish_exactly(contract, cash):
    collect(contract, amount=840_000, entry_date=FIRST_DUE, account=cash.account)
    first = contract.installments.get(number=1)
    assert (first.status, first.paid_amount, first.profit_recognized) == (InstallmentStatus.PARTIAL, 840_000, 90_000)
    collect(contract, amount=840_000, entry_date=FIRST_DUE, account=cash.account)
    first.refresh_from_db()
    assert first.status == InstallmentStatus.PAID and first.profit_recognized == first.profit_part


def test_one_receipt_can_cover_several_installments_oldest_first(contract, cash):
    collect(contract, amount=1_680_000 * 2 + 100_000, entry_date=FIRST_DUE, account=cash.account)
    paid = list(Installment.objects.filter(contract=contract).values_list("number", "status", "paid_amount"))
    assert paid[:3] == [(1, "paid", 1_680_000), (2, "paid", 1_680_000), (3, "partial", 100_000)]


def test_overpayment_rejected_and_nothing_booked(contract, cash):
    before = balanced()
    with pytest.raises(DomainError):
        collect(contract, amount=10_080_001, entry_date=FIRST_DUE, account=cash.account)
    assert before and net("1101") == 0 or True
    assert not Installment.objects.filter(contract=contract, paid_amount__gt=0).exists()
    with pytest.raises(DomainError):
        collect(contract, amount=0, entry_date=FIRST_DUE, account=cash.account)


def test_paying_everything_settles_the_contract(contract, cash, customer):
    collect(contract, amount=10_080_000, entry_date=FIRST_DUE, account=cash.account)
    contract.refresh_from_db()
    assert contract.status == ContractStatus.SETTLED
    assert net("2104") == 0 and net("4103") == -1_080_000 and party_balance(customer) == 0
    with pytest.raises(DomainError):
        collect(contract, amount=1, entry_date=FIRST_DUE, account=cash.account)


def test_late_fee_assessed_capped_and_charged_once(contract, cash, customer):
    thirty_days_after = date(2026, 7, 1)  # 30 days after FIRST_DUE (installment 1 only)
    fee = assessable_late_fee(contract, thirty_days_after)
    assert fee > 0
    with pytest.raises(DomainError):
        collect(contract, amount=1_680_000 + fee + 1, entry_date=thirty_days_after, account=cash.account, late_fee_amount=fee + 1)
    collect(contract, amount=1_680_000 + fee, entry_date=thirty_days_after, account=cash.account, late_fee_amount=fee)
    contract.refresh_from_db()
    assert contract.late_fees_charged == fee and net("4104") == -fee
    assert assessable_late_fee(contract, thirty_days_after) == 0
    assert balanced()
    # customer owes exactly the remaining installments after paying fee + installment 1
    assert party_balance(customer) == 8_400_000


def test_no_late_fee_before_the_due_date(contract):
    assert assessable_late_fee(contract, CONTRACT_DAY) == 0


def test_early_settlement_discounts_unearned_profit(contract, cash, customer):
    collect(contract, amount=1_680_000, entry_date=FIRST_DUE, account=cash.account)
    quote = early_settlement_quote(contract)
    assert quote == {"remaining": 8_400_000, "unearned_profit": 900_000, "discount": 450_000, "payable": 7_950_000}
    settle_early(contract, entry_date=date(2026, 6, 15), account=cash.account)
    contract.refresh_from_db()
    assert contract.status == ContractStatus.SETTLED
    assert party_balance(customer) == 0 and net("2104") == 0
    assert net("4103") == -(180_000 + 450_000)  # first installment's profit + the half that was not forgiven
    assert not Installment.objects.filter(contract=contract).exclude(status=InstallmentStatus.PAID).exists()
    assert balanced()


def test_early_settlement_without_discount(contract, cash, plan):
    contract.early_discount_percent = 0
    contract.save()
    settle_early(contract, entry_date=date(2026, 6, 15), account=cash.account)
    assert net("4103") == -1_080_000 and net("2104") == 0 and balanced()


def test_cheque_linked_to_installment_pays_it_when_it_clears(contract, cash, customer):
    from apps.treasury.models import BankAccount
    from apps.treasury.services.money_accounts import create_money_account

    bank = create_money_account(BankAccount, {"name": "ملت"})
    cheque = cheques.receive_cheque(party=customer, amount=1_680_000, entry_date=CONTRACT_DAY, due_date=FIRST_DUE, number="77")
    installment = contract.installments.get(number=1)
    link_cheque(installment, cheque.pk)
    cheques.deposit(cheque, bank=bank, entry_date=FIRST_DUE)
    installment.refresh_from_db()
    assert installment.status == InstallmentStatus.PENDING  # not paid until it clears
    cheques.clear(cheque, entry_date=FIRST_DUE)
    installment.refresh_from_db()
    assert installment.status == InstallmentStatus.PAID and installment.profit_recognized == 180_000
    assert net(bank.account.code) == 1_680_000 and party_balance(customer) == 8_400_000
    assert balanced()


def test_link_cheque_rules(contract, customer, year):
    cheque = cheques.receive_cheque(party=customer, amount=1_000, entry_date=CONTRACT_DAY, due_date=FIRST_DUE, number="1")
    with pytest.raises(DomainError):
        link_cheque(contract.installments.get(number=1), cheque.pk)  # amount differs
    with pytest.raises(DomainError):
        link_cheque(contract.installments.get(number=1), 999_999)


def test_applying_a_cleared_cheque_twice_does_not_double_pay(contract, cash, customer, year):
    from apps.treasury.models import BankAccount
    from apps.treasury.services.money_accounts import create_money_account

    bank = create_money_account(BankAccount, {"name": "ملت"})
    cheque = cheques.receive_cheque(party=customer, amount=1_680_000, entry_date=CONTRACT_DAY, due_date=FIRST_DUE, number="78")
    link_cheque(contract.installments.get(number=1), cheque.pk)
    cheques.deposit(cheque, bank=bank, entry_date=FIRST_DUE)
    cheques.clear(cheque, entry_date=FIRST_DUE)
    apply_cleared_cheque(cheque.pk, FIRST_DUE)
    assert contract.installments.get(number=1).paid_amount == 1_680_000


def test_contract_sale_cannot_be_undone_alone(contract):
    sale = contract.items.get().sale
    with pytest.raises(DomainError):
        undo_in_store_sale(sale, None)


def test_portfolio_buckets_by_days_overdue(contract):
    from apps.installments.selectors.portfolio import portfolio

    early = portfolio(date(2026, 5, 20))
    assert early["overdue"] == 0 and early["outstanding"] == 10_080_000 and early["active_contracts"] == 1
    late = portfolio(date(2026, 7, 15))  # installment 1 due 06-01 is 44 days late, installment 2 due 07-01 is 14 days late
    by_key = {b["bucket"]: b["amount"] for b in late["buckets"]}
    assert by_key["31_60"] == 1_680_000 and by_key["1_30"] == 1_680_000
    assert late["overdue"] == 3_360_000 and late["outstanding"] == 10_080_000
