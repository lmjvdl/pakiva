from dataclasses import dataclass
from datetime import date

from django.db.models import Sum

from apps.accounting.models import Account, AccountKind, JournalLine
from apps.accounting.selectors.balances import TrialRow, trial_balance

VAT_PAYABLE, VAT_INPUT = "2103", "1111"


@dataclass(frozen=True)
class Section:
    title: str
    rows: list[TrialRow]


def _section(title: str, rows: list[TrialRow], kinds: set[str]) -> Section:
    return Section(title, [row for row in rows if row.account.kind in kinds and row.account.is_postable])


def income_statement(*, fiscal_year_id: int, up_to: date | None = None) -> dict[str, object]:
    """Revenue minus cost of goods and expenses; contra-revenue accounts (returns) reduce revenue through their balance sign."""
    rows = trial_balance(fiscal_year_id=fiscal_year_id, up_to=up_to)
    revenue, cost, expense = (_section(title, rows, {kind}) for title, kind in (("درآمدها", AccountKind.REVENUE), ("بهای تمام‌شده", AccountKind.COST), ("هزینه‌ها", AccountKind.EXPENSE)))
    revenue_total = sum(-(row.debit - row.credit) for row in revenue.rows)
    cost_total = sum(row.debit - row.credit for row in cost.rows)
    expense_total = sum(row.debit - row.credit for row in expense.rows)
    return {
        "revenue": revenue, "cost": cost, "expense": expense, "revenue_total": revenue_total, "cost_total": cost_total, "expense_total": expense_total,
        "gross_profit": revenue_total - cost_total, "net_profit": revenue_total - cost_total - expense_total,
    }


def balance_sheet(*, fiscal_year_id: int, up_to: date | None = None) -> dict[str, object]:
    """Assets against liabilities and equity; the period profit is added to equity so the sheet always balances."""
    rows = trial_balance(fiscal_year_id=fiscal_year_id, up_to=up_to)
    assets, liabilities, equity = (_section(title, rows, {kind}) for title, kind in (("دارایی‌ها", AccountKind.ASSET), ("بدهی‌ها", AccountKind.LIABILITY), ("حقوق صاحبان سرمایه", AccountKind.EQUITY)))
    profit = income_statement(fiscal_year_id=fiscal_year_id, up_to=up_to)["net_profit"]
    assets_total = sum(row.debit - row.credit for row in assets.rows)
    liabilities_total = sum(row.credit - row.debit for row in liabilities.rows)
    equity_total = sum(row.credit - row.debit for row in equity.rows) + int(profit)
    return {
        "assets": assets, "liabilities": liabilities, "equity": equity, "period_profit": profit,
        "assets_total": assets_total, "liabilities_total": liabilities_total, "equity_total": equity_total, "balanced": assets_total == liabilities_total + equity_total,
    }


def vat_report(*, fiscal_year_id: int, up_to: date | None = None) -> dict[str, int]:
    """Output VAT collected, input VAT paid and the net amount owed to the tax authority."""
    rows = {row.account.code: row for row in trial_balance(fiscal_year_id=fiscal_year_id, up_to=up_to)}
    output = rows[VAT_PAYABLE].credit - rows[VAT_PAYABLE].debit if VAT_PAYABLE in rows else 0
    input_vat = rows[VAT_INPUT].debit - rows[VAT_INPUT].credit if VAT_INPUT in rows else 0
    return {"output_vat": output, "input_vat": input_vat, "payable": output - input_vat}


@dataclass(frozen=True)
class LedgerRow:
    line: JournalLine
    balance: int


def account_ledger(account: Account, *, date_from: date | None = None, date_to: date | None = None) -> tuple[int, list[LedgerRow]]:
    """Opening balance and chronological lines of one account (and its children) with a running debit-minus-credit balance."""
    lines = JournalLine.objects.filter(account__code__startswith=account.code).select_related("entry", "account", "party").order_by("entry__date", "entry__number", "id")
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
        rows.append(LedgerRow(line, running))
    return opening, rows

