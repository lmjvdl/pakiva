from datetime import date

import pytest

from apps.accounting.models import Account
from apps.accounting.selectors import reports
from apps.accounting.services.fiscal_year import create_fiscal_year
from apps.accounting.services.journal import LineInput, post_entry

DAY = date(2026, 5, 1)
BASE = "/api/admin/accounting/reports"


def acc(code: str) -> Account:
    return Account.objects.get(code=code)


@pytest.fixture
def year(db):
    return create_fiscal_year(1405)


@pytest.fixture
def books(year):
    """Capital 1M; sale 400k (cost 150k, VAT 36k included); rent expense 50k; one return of 20k."""
    post_entry(entry_date=DAY, description="capital", lines=[LineInput(acc("1101"), debit=1_000_000), LineInput(acc("3101"), credit=1_000_000)])
    post_entry(entry_date=DAY, description="sale", lines=[LineInput(acc("1101"), debit=400_000), LineInput(acc("4101"), credit=364_000), LineInput(acc("2103"), credit=36_000)])
    post_entry(entry_date=DAY, description="cogs", lines=[LineInput(acc("5101"), debit=150_000), LineInput(acc("1109"), credit=150_000)])
    post_entry(entry_date=DAY, description="rent", lines=[LineInput(acc("6107"), debit=50_000), LineInput(acc("1101"), credit=50_000)])
    post_entry(entry_date=DAY, description="return", lines=[LineInput(acc("4102"), debit=20_000), LineInput(acc("1101"), credit=20_000)])


def test_income_statement(year, books):
    data = reports.income_statement(fiscal_year_id=year.pk)
    assert data["revenue_total"] == 364_000 - 20_000
    assert data["gross_profit"] == 344_000 - 150_000
    assert data["net_profit"] == 344_000 - 150_000 - 50_000


def test_balance_sheet_balances_with_period_profit(year, books):
    data = reports.balance_sheet(fiscal_year_id=year.pk)
    assert data["balanced"] is True
    assert data["period_profit"] == 144_000
    assert data["equity_total"] == 1_000_000 + 144_000


def test_vat_report(year, books):
    assert reports.vat_report(fiscal_year_id=year.pk) == {"output_vat": 36_000, "input_vat": 0, "payable": 36_000}


def test_ledger_has_running_balance_and_opening(year, books):
    opening, rows = reports.account_ledger(acc("1101"))
    assert opening == 0 and [r.balance for r in rows] == [1_000_000, 1_400_000, 1_350_000, 1_330_000]
    opening, rows = reports.account_ledger(acc("1101"), date_from=date(2026, 6, 1))
    assert opening == 1_330_000 and rows == []


def test_report_endpoints(admin, year, books):
    income = admin.get(f"{BASE}/income-statement/?fiscal_year={year.pk}").json()["data"]
    assert income["net_profit"] == 144_000 and income["revenue"]["rows"]
    assert admin.get(f"{BASE}/balance-sheet/?fiscal_year={year.pk}").json()["data"]["balanced"] is True
    assert admin.get(f"{BASE}/vat/?fiscal_year={year.pk}").json()["data"]["payable"] == 36_000
    ledger = admin.get(f"{BASE}/ledger/?account=1101").json()["data"]
    assert ledger["rows"][-1]["balance"] == 1_330_000
    assert admin.get(f"{BASE}/income-statement/").status_code == 400


def test_csv_export(admin, year, books):
    response = admin.get(f"{BASE}/export/trial-balance/?fiscal_year={year.pk}")
    text = response.content.decode("utf-8-sig")
    assert response.status_code == 200 and response["Content-Type"].startswith("text/csv")
    assert text.splitlines()[0].startswith("کد,") and "1101" in text
    assert "1330000" in admin.get(f"{BASE}/export/ledger/?account=1101").content.decode("utf-8-sig")
    assert admin.get(f"{BASE}/export/unknown/").status_code == 404
