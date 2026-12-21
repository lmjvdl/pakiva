from datetime import date

import pytest

from apps.accounting.models import Account
from apps.accounting.selectors.balances import trial_balance
from apps.accounting.selectors.statement import party_balance
from apps.common.exceptions import DomainError
from apps.treasury.models import ChequeStatus
from apps.treasury.selectors.balances import account_balance
from apps.treasury.services import cheque as svc
from apps.treasury.tests.conftest import DAY

DUE = date(2026, 6, 1)


def code_balance(code: str) -> int:
    return account_balance(Account.objects.get(code=code))


def owes(customer, amount=10_000) -> None:
    """The customer owes us `amount` from a credit sale, which the cheque will settle."""
    from apps.accounting.services.journal import LineInput, post_entry

    post_entry(entry_date=DAY, description="sale", lines=[LineInput(Account.objects.get(code="1105"), debit=amount, party=customer), LineInput(Account.objects.get(code="4101"), credit=amount)])


def received(customer, amount=10_000, **extra):
    return svc.receive_cheque(party=customer, amount=amount, entry_date=DAY, due_date=DUE, number="123", **extra)


def books_balanced(year) -> bool:
    rows = trial_balance(fiscal_year_id=year.pk)
    return sum(r.debit for r in rows) == sum(r.credit for r in rows)


def test_receiving_a_cheque_moves_debt_into_notes(year, customer):
    owes(customer)
    cheque = received(customer)
    assert cheque.status == ChequeStatus.IN_HAND
    assert code_balance("1106") == 10_000 and code_balance("1105") == 0
    assert party_balance(customer) == 10_000  # still owes, now through the cheque


def test_deposit_then_clear_lands_in_bank(year, customer, bank):
    cheque = received(customer)
    svc.deposit(cheque, bank=bank, entry_date=DAY)
    assert code_balance("1107") == 10_000 and code_balance("1106") == 0
    svc.clear(cheque, entry_date=DAY)
    cheque.refresh_from_db()
    assert cheque.status == ChequeStatus.CLEARED
    assert account_balance(bank.account) == 10_000 and code_balance("1107") == 0
    assert books_balanced(year)


def test_bounce_restores_customer_debt_and_take_back_returns_it_to_notes(year, customer, bank):
    owes(customer)
    cheque = received(customer)
    svc.deposit(cheque, bank=bank, entry_date=DAY)
    svc.bounce(cheque, entry_date=DAY, note="کسری موجودی")
    assert code_balance("1105") == 10_000 and code_balance("1107") == 0
    svc.take_back(cheque, entry_date=DAY)
    assert code_balance("1106") == 10_000 and code_balance("1105") == 0
    assert books_balanced(year)


def test_endorse_to_supplier_reduces_payable(year, customer, supplier):
    from apps.accounting.services.journal import LineInput, post_entry

    post_entry(entry_date=DAY, description="buy", lines=[LineInput(Account.objects.get(code="1109"), debit=10_000), LineInput(Account.objects.get(code="2101"), credit=10_000, party=supplier)])
    cheque = received(customer)
    svc.endorse(cheque, to=supplier, entry_date=DAY)
    cheque.refresh_from_db()
    assert cheque.status == ChequeStatus.ENDORSED and cheque.endorsed_to == supplier
    assert party_balance(supplier) == 0 and code_balance("1106") == 0


def test_return_to_customer_restores_debt(year, customer):
    owes(customer)
    cheque = received(customer)
    svc.return_to_customer(cheque, entry_date=DAY)
    assert code_balance("1105") == 10_000 and code_balance("1106") == 0


def test_issued_cheque_lifecycle(year, supplier, bank):
    cheque = svc.issue_cheque(party=supplier, bank=bank, amount=7_000, entry_date=DAY, due_date=DUE, number="55")
    assert code_balance("2102") == -7_000  # credit balance
    svc.pay_issued(cheque, entry_date=DAY)
    assert account_balance(bank.account) == -7_000 and code_balance("2102") == 0
    assert books_balanced(year)


def test_cancel_issued_restores_payable(year, supplier, bank):
    cheque = svc.issue_cheque(party=supplier, bank=bank, amount=7_000, entry_date=DAY, due_date=DUE, number="55")
    svc.cancel_issued(cheque, entry_date=DAY)
    assert code_balance("2102") == 0 and party_balance(supplier) == 0


@pytest.mark.parametrize("action", ["clear", "bounce", "take_back"])
def test_invalid_transitions_rejected(year, customer, action):
    cheque = received(customer)
    kwargs = {"entry_date": DAY}
    with pytest.raises(DomainError):
        getattr(svc, action)(cheque, **kwargs)


def test_terminal_statuses_are_final(year, customer, bank):
    cheque = received(customer)
    svc.deposit(cheque, bank=bank, entry_date=DAY)
    svc.clear(cheque, entry_date=DAY)
    with pytest.raises(DomainError):
        svc.bounce(cheque, entry_date=DAY)


def test_duplicate_sayad_id_rejected(year, customer):
    received(customer, sayad_id="1234567890123456")
    with pytest.raises(DomainError):
        received(customer, sayad_id="1234567890123456")


def test_events_record_every_transition(year, customer, bank):
    cheque = received(customer)
    svc.deposit(cheque, bank=bank, entry_date=DAY)
    assert [e.to_status for e in cheque.events.all()] == ["in_hand", "deposited"]


def test_api_flow(admin, year, customer, bank):
    base = "/api/admin/treasury/cheques"
    created = admin.post(f"{base}/", {
        "direction": "received", "party": customer.pk, "amount": 5000, "date": DAY.isoformat(), "due_date": DUE.isoformat(), "number": "9", "sayad_id": "1111222233334444",
    }, format="json")
    assert created.status_code == 201, created.json()
    cid = created.json()["data"]["id"]
    assert admin.post(f"{base}/{cid}/clear/", {"date": DAY.isoformat()}, format="json").status_code == 400
    assert admin.post(f"{base}/{cid}/deposit/", {"date": DAY.isoformat()}, format="json").status_code == 400  # bank missing
    ok = admin.post(f"{base}/{cid}/deposit/", {"date": DAY.isoformat(), "bank_account": bank.pk}, format="json")
    assert ok.status_code == 200 and ok.json()["data"]["status"] == "deposited"
    assert admin.post(f"{base}/{cid}/clear/", {"date": DAY.isoformat()}, format="json").json()["data"]["status"] == "cleared"
    summary = admin.get(f"{base}/summary/").json()["data"]
    assert summary == [{"direction": "received", "status": "cleared", "count": 1, "total": 5000}]


def test_api_validation(admin, year, customer, bank):
    base = "/api/admin/treasury/cheques/"
    bad_sayad = admin.post(base, {"direction": "received", "party": customer.pk, "amount": 1, "date": DAY.isoformat(), "due_date": DUE.isoformat(), "number": "1", "sayad_id": "12"}, format="json")
    assert bad_sayad.status_code == 400
    no_bank = admin.post(base, {"direction": "issued", "party": customer.pk, "amount": 1, "date": DAY.isoformat(), "due_date": DUE.isoformat(), "number": "1"}, format="json")
    assert no_bank.status_code == 400
    early_due = admin.post(base, {"direction": "received", "party": customer.pk, "amount": 1, "date": DUE.isoformat(), "due_date": DAY.isoformat(), "number": "1"}, format="json")
    assert early_due.status_code == 400
