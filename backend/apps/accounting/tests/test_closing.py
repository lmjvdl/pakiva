from datetime import date

import pytest

from apps.accounting.models import Account, JournalEntry, Party, PartyKind
from apps.accounting.selectors import reports
from apps.accounting.selectors.balances import trial_balance
from apps.accounting.selectors.statement import party_balance
from apps.accounting.services.closing import close_fiscal_year
from apps.accounting.services.fiscal_year import create_fiscal_year
from apps.accounting.services.journal import LineInput, post_entry
from apps.common.exceptions import DomainError


def acc(code: str) -> Account:
    return Account.objects.get(code=code)


@pytest.fixture
def years(db):
    return create_fiscal_year(1405), create_fiscal_year(1406)


@pytest.fixture
def books(years):
    customer = Party.objects.create(name="علی", kind=PartyKind.CUSTOMER)
    day = date(2026, 5, 1)
    post_entry(entry_date=day, description="capital", lines=[LineInput(acc("1101"), debit=1_000_000), LineInput(acc("3101"), credit=1_000_000)])
    post_entry(entry_date=day, description="credit sale", lines=[LineInput(acc("1105"), debit=500_000, party=customer), LineInput(acc("4101"), credit=500_000)])
    post_entry(entry_date=day, description="rent", lines=[LineInput(acc("6107"), debit=120_000), LineInput(acc("1101"), credit=120_000)])
    return customer


def test_closing_moves_profit_to_retained_earnings_and_carries_balances(years, books):
    year, following = years
    close_fiscal_year(year)
    year.refresh_from_db()
    assert year.is_closed
    rows = {r.account.code: r for r in trial_balance(fiscal_year_id=year.pk)}
    assert rows["4101"].debit == rows["4101"].credit and rows["6107"].debit == rows["6107"].credit  # temporary accounts are zeroed
    assert rows["3102"].credit == 380_000
    opening = trial_balance(fiscal_year_id=following.pk)
    balances = {r.account.code: r.debit - r.credit for r in opening}
    assert balances == {"1101": 880_000, "1105": 500_000, "3101": -1_000_000, "3102": -380_000}
    assert sum(r.debit for r in opening) == sum(r.credit for r in opening)
    assert party_balance(books) == 500_000  # the customer's debt survives the year change
    assert reports.balance_sheet(fiscal_year_id=following.pk)["balanced"] is True


def test_closing_is_one_time_and_needs_the_next_year(db, years):
    year, _ = years
    close_fiscal_year(year)
    with pytest.raises(DomainError):
        close_fiscal_year(year)
    last = create_fiscal_year(1410)
    with pytest.raises(DomainError):
        close_fiscal_year(last)


def test_closed_year_rejects_new_entries(years, books):
    close_fiscal_year(years[0])
    with pytest.raises(DomainError):
        post_entry(entry_date=date(2026, 6, 1), description="late", lines=[LineInput(acc("1101"), debit=1), LineInput(acc("4101"), credit=1)])
    assert JournalEntry.objects.filter(source_type="fiscal_year").count() == 2
