from typing import Any

from django.db.models import Count
from rest_framework.permissions import BasePermission
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.responses import success_response
from apps.orders.codenames import ORDER_VIEW
from apps.rbac.permissions import has_permission
from apps.rbac.services.access import permission_check
from apps.reports.codenames import REPORT_PROFIT_VIEW, REPORT_VIEW
from apps.reports.selectors import others, sales
from apps.reports.services.csv_export import csv_response
from apps.reports.services.periods import DateRange, RangeSerializer
from apps.reviews.codenames import REVIEW_MODERATE

Column = dict[str, str]

MONEY_COLUMNS: list[Column] = [
    {"key": "orders", "label": "تعداد سفارش"}, {"key": "units", "label": "تعداد کالا"},
    {"key": "revenue", "label": "فروش (تومان)"}, {"key": "discount", "label": "تخفیف (تومان)"},
    {"key": "cost", "label": "بهای خرید (تومان)"}, {"key": "profit", "label": "سود ناخالص (تومان)"}, {"key": "margin", "label": "حاشیه سود (٪)"},
]


class ReportView(APIView):
    """Base: parse the range, build the payload, optionally export the main table as CSV."""

    permission_classes: list[type[BasePermission]] = [has_permission(REPORT_VIEW)]
    filename = "report"

    def build(self, date_range: DateRange, granularity: str) -> dict[str, Any]:
        raise NotImplementedError

    def get(self, request: Request) -> Response:
        params = RangeSerializer(data=request.query_params)
        params.is_valid(raise_exception=True)
        date_range = params.to_range()
        payload = self.build(date_range, params.validated_data["granularity"])
        payload["range"] = {"start": date_range.start.isoformat(), "end": date_range.end.isoformat()}
        if request.query_params.get("export") == "csv":
            table = payload["table"]
            return csv_response(f"{self.filename}-{date_range.start}-{date_range.end}", table["columns"], table["rows"])
        return success_response(payload)


class ProfitReportView(ReportView):
    permission_classes = [has_permission(REPORT_PROFIT_VIEW)]


def _delta(current: int | float, previous: int | float) -> float | None:
    return round((current - previous) / previous * 100, 1) if previous else None


class OverviewReportView(ProfitReportView):
    filename = "overview"

    def build(self, date_range: DateRange, granularity: str) -> dict[str, Any]:
        allowed = permission_check(self.request.user)
        current, previous = sales.totals(date_range), sales.totals(date_range.previous())
        current["aov"] = round(current["revenue"] / current["orders"]) if current["orders"] else 0
        deltas = {key: _delta(current[key], previous[key]) for key in ("revenue", "profit", "orders", "units")}
        series = sales.timeseries(date_range, granularity)
        return {
            "summary": current, "previous": previous, "deltas": deltas, "series": series,
            "live": others.live_counters(allowed),
            "orders": others.orders_report(date_range) if allowed(ORDER_VIEW) else {},
            "community": others.community_overview() if allowed(REVIEW_MODERATE) else {},
            "table": {"columns": [{"key": "label", "label": "بازه"}, *MONEY_COLUMNS], "rows": series},
        }


class SalesReportView(ProfitReportView):
    """Sales and profit over a range, grouped into sub-ranges (day/week/Jalali month/year)."""

    filename = "sales-profit"

    def build(self, date_range: DateRange, granularity: str) -> dict[str, Any]:
        series = sales.timeseries(date_range, granularity)
        return {
            "summary": sales.totals(date_range), "series": series, "granularity": granularity,
            "table": {"columns": [{"key": "label", "label": "بازه"}, *MONEY_COLUMNS], "rows": series},
        }


class _BreakdownView(ProfitReportView):
    fields: tuple[str, ...] = ()
    label_columns: list[Column] = []

    def build(self, date_range: DateRange, granularity: str) -> dict[str, Any]:
        rows = sales.breakdown(date_range, *self.fields, limit=200)
        for row in rows:
            for field in self.fields:
                row[field] = row[field] or "نامشخص"
        return {"summary": sales.totals(date_range), "table": {"columns": [*self.label_columns, *MONEY_COLUMNS], "rows": rows}}


class ProductsReportView(_BreakdownView):
    filename = "products"
    fields = ("sku", "title")
    label_columns = [{"key": "sku", "label": "کد کالا"}, {"key": "title", "label": "محصول"}]


class VariantsReportView(_BreakdownView):
    """Sales of each variety and color, for the products that have them."""

    filename = "variants"
    fields = ("sku", "title", "option_name", "color_name")
    label_columns = [{"key": "sku", "label": "کد کالا"}, {"key": "title", "label": "محصول"}, {"key": "option_name", "label": "تنوع"}, {"key": "color_name", "label": "رنگ"}]

    def build(self, date_range: DateRange, granularity: str) -> dict[str, Any]:
        sold = [source.exclude(option_name="", color_name="") for source in sales.sources(date_range)]
        rows = sales.with_profit_rows(sold, *self.fields, limit=500)
        for row in rows:
            row["option_name"], row["color_name"] = row["option_name"] or "—", row["color_name"] or "—"
        return {"summary": sales.aggregate(sold), "table": {"columns": [*self.label_columns, *MONEY_COLUMNS], "rows": rows}}


class CategoriesReportView(_BreakdownView):
    filename = "categories"
    fields = ("product__category__name",)
    label_columns = [{"key": "product__category__name", "label": "دسته‌بندی"}]


class BrandsReportView(_BreakdownView):
    filename = "brands"
    fields = ("brand_name",)
    label_columns = [{"key": "brand_name", "label": "برند"}]


class OwnersReportView(_BreakdownView):
    filename = "owners"
    fields = ("owner_name",)
    label_columns = [{"key": "owner_name", "label": "مالک"}]


class DiscountsReportView(ProfitReportView):
    filename = "discounts"

    def build(self, date_range: DateRange, granularity: str) -> dict[str, Any]:
        discounted = [source.filter(discount_percent__gt=0) for source in sales.sources(date_range)]
        rows = [
            {**row, "title": row["title"], "sku": row["sku"]}
            for row in sales.with_profit_rows(discounted, "sku", "title")
        ]
        overall, part = sales.totals(date_range), sales.aggregate(discounted)
        share = round(part["revenue"] / overall["revenue"] * 100, 1) if overall["revenue"] else 0.0
        return {
            "summary": {"discount_given": part["discount"], "discounted_revenue": part["revenue"], "discounted_profit": part["profit"], "share_of_revenue": share},
            "table": {"columns": [{"key": "sku", "label": "کد کالا"}, {"key": "title", "label": "محصول"}, *MONEY_COLUMNS], "rows": rows},
        }


class CustomersReportView(ReportView):
    filename = "customers"

    def build(self, date_range: DateRange, granularity: str) -> dict[str, Any]:
        data = others.customers_report(date_range)
        columns = [{"key": "mobile", "label": "موبایل"}, {"key": "name", "label": "نام"}, {"key": "orders", "label": "تعداد سفارش"}, {"key": "spent", "label": "مجموع خرید (تومان)"}]
        return {"summary": data["summary"], "table": {"columns": columns, "rows": data["rows"]}}


class InventoryReportView(ProfitReportView):
    filename = "inventory"

    def build(self, date_range: DateRange, granularity: str) -> dict[str, Any]:
        data = others.inventory_report()
        columns = [{"key": "sku", "label": "کد کالا"}, {"key": "title", "label": "محصول"}, {"key": "stock", "label": "موجودی"}, {"key": "variants", "label": "موجودی هر تنوع و رنگ"}]
        return {"summary": data["summary"], "table": {"columns": columns, "rows": data["rows"]}}


class PaymentsReportView(ReportView):
    filename = "payments"

    def build(self, date_range: DateRange, granularity: str) -> dict[str, Any]:
        rows = others.payments_report(date_range)
        columns = [{"key": "gateway", "label": "درگاه"}, {"key": "status", "label": "وضعیت"}, {"key": "count", "label": "تعداد"}, {"key": "amount", "label": "مبلغ (تومان)"}]
        return {"summary": {"paid_amount": sum(r["amount"] for r in rows if r["status"] == "paid")}, "table": {"columns": columns, "rows": rows}}


class OrdersReportView(ReportView):
    filename = "orders"

    def build(self, date_range: DateRange, granularity: str) -> dict[str, Any]:
        data = others.orders_report(date_range)
        columns = [{"key": "province", "label": "استان"}, {"key": "orders", "label": "تعداد سفارش"}, {"key": "total", "label": "مبلغ (تومان)"}]
        return {"by_status": data["by_status"], "table": {"columns": columns, "rows": data["by_province"]}}


class TicketsReportView(ReportView):
    filename = "tickets"

    def build(self, date_range: DateRange, granularity: str) -> dict[str, Any]:
        data = others.tickets_report(date_range)
        columns = [{"key": "department", "label": "دپارتمان"}, {"key": "count", "label": "تعداد تیکت"}]
        return {"summary": data["summary"], "by_status": data["by_status"], "table": {"columns": columns, "rows": data["by_department"]}}


class ReturnsReportView(ReportView):
    filename = "returns"

    def build(self, date_range: DateRange, granularity: str) -> dict[str, Any]:
        data = others.returns_report(date_range)
        columns = [{"key": "reason", "label": "دلیل مرجوعی"}, {"key": "requests", "label": "تعداد درخواست"}, {"key": "units", "label": "تعداد کالا"}]
        return {"summary": data["summary"], "table": {"columns": columns, "rows": data["rows"]}}
