import csv
from datetime import date

from django.http import Http404, HttpResponse
from django.shortcuts import get_object_or_404
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import BasePermission
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounting import messages
from apps.accounting.codenames import ACCOUNTING_VIEW
from apps.accounting.models import Account, FiscalYear
from apps.accounting.selectors import reports
from apps.accounting.selectors.balances import trial_balance
from apps.common.responses import success_response
from apps.rbac.permissions import has_permission


def _date(request: Request, name: str) -> date | None:
    raw = request.query_params.get(name)
    if not raw:
        return None
    try:
        return date.fromisoformat(raw)
    except ValueError as error:
        raise ValidationError({name: [messages.ENTRY_NO_FISCAL_YEAR]}) from error


def _year(request: Request) -> FiscalYear:
    try:
        return get_object_or_404(FiscalYear, pk=int(request.query_params.get("fiscal_year", "")))
    except ValueError as error:
        raise ValidationError({"fiscal_year": [messages.ENTRY_NO_FISCAL_YEAR]}) from error


def _rows(section: reports.Section) -> list[dict[str, object]]:
    return [{"code": row.account.code, "name": row.account.name, "debit": row.debit, "credit": row.credit, "balance": row.balance} for row in section.rows]


class ReportView(APIView):
    """Base for read-only report endpoints: needs the ledger view permission."""

    def get_permissions(self) -> list[BasePermission]:
        return [has_permission(ACCOUNTING_VIEW)()]


class IncomeStatementView(ReportView):
    def get(self, request: Request) -> Response:
        data = reports.income_statement(fiscal_year_id=_year(request).pk, up_to=_date(request, "up_to"))
        sections = {key: {"title": data[key].title, "rows": _rows(data[key])} for key in ("revenue", "cost", "expense")}
        totals = {key: data[key] for key in ("revenue_total", "cost_total", "expense_total", "gross_profit", "net_profit")}
        return success_response({**sections, **totals})


class BalanceSheetView(ReportView):
    def get(self, request: Request) -> Response:
        data = reports.balance_sheet(fiscal_year_id=_year(request).pk, up_to=_date(request, "up_to"))
        sections = {key: {"title": data[key].title, "rows": _rows(data[key])} for key in ("assets", "liabilities", "equity")}
        totals = {key: data[key] for key in ("period_profit", "assets_total", "liabilities_total", "equity_total", "balanced")}
        return success_response({**sections, **totals})


class VatReportView(ReportView):
    def get(self, request: Request) -> Response:
        return success_response(reports.vat_report(fiscal_year_id=_year(request).pk, up_to=_date(request, "up_to")))


class LedgerView(ReportView):
    """General ledger of one account (children included) with a running balance."""

    def get(self, request: Request) -> Response:
        account = get_object_or_404(Account, code=request.query_params.get("account", ""))
        opening, rows = reports.account_ledger(account, date_from=_date(request, "date_from"), date_to=_date(request, "date_to"))
        data = [
            {
                "date": row.line.entry.date, "entry_number": row.line.entry.number, "account": row.line.account.code, "description": row.line.description or row.line.entry.description,
                "party": row.line.party.name if row.line.party else "", "debit": row.line.debit, "credit": row.line.credit, "balance": row.balance,
            }
            for row in rows
        ]
        return success_response({"account": {"code": account.code, "name": account.name}, "opening": opening, "rows": data})


class CsvExportView(ReportView):
    """Download a report as a UTF-8 (BOM) CSV that Excel opens with Persian text intact."""

    def get(self, request: Request, name: str) -> HttpResponse:
        builders = {"trial-balance": self._trial_balance, "ledger": self._ledger}
        if name not in builders:
            raise Http404
        header, rows = builders[name](request)
        response = HttpResponse(content_type="text/csv; charset=utf-8")
        response["Content-Disposition"] = f'attachment; filename="{name}.csv"'
        response.write("﻿")
        writer = csv.writer(response)
        writer.writerow(header)
        writer.writerows(rows)
        return response

    @staticmethod
    def _trial_balance(request: Request) -> tuple[list[str], list[list[object]]]:
        rows = trial_balance(fiscal_year_id=_year(request).pk, up_to=_date(request, "up_to"))
        return ["کد", "سرفصل", "گردش بدهکار", "گردش بستانکار", "مانده"], [[r.account.code, r.account.name, r.debit, r.credit, r.balance] for r in rows]

    @staticmethod
    def _ledger(request: Request) -> tuple[list[str], list[list[object]]]:
        account = get_object_or_404(Account, code=request.query_params.get("account", ""))
        _, rows = reports.account_ledger(account, date_from=_date(request, "date_from"), date_to=_date(request, "date_to"))
        header = ["تاریخ", "شماره سند", "حساب", "شرح", "طرف‌حساب", "بدهکار", "بستانکار", "مانده"]
        return header, [[r.line.entry.date, r.line.entry.number, r.line.account.code, r.line.description or r.line.entry.description, r.line.party.name if r.line.party else "", r.line.debit, r.line.credit, r.balance] for r in rows]
