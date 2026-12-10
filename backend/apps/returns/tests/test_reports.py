from datetime import date

import pytest

from apps.reports.selectors import sales
from apps.reports.services.periods import DateRange
from apps.returns.tests.conftest import act, inspect


def today_range() -> DateRange:
    return DateRange(date.today(), date.today())


@pytest.mark.django_db
def test_returned_units_leave_revenue_and_a_damaged_unit_stays_in_cost(admin, approved, order) -> None:
    before = sales.totals(today_range())
    assert (before["revenue"], before["cost"], before["units"]) == (3 * 80_000, 3 * 50_000, 3)
    inspect(admin, approved, accepted=2, restock=1)
    act(admin, approved, "refund", {"reference": "T"})
    after = sales.totals(today_range())
    assert after["revenue"] == 1 * 80_000
    assert after["units"] == 1
    assert after["cost"] == 3 * 50_000 - 1 * 50_000
    assert after["profit"] == 80_000 - 100_000


@pytest.mark.django_db
def test_returns_report_counts_refunds_and_reasons(admin, approved) -> None:
    inspect(admin, approved, accepted=3, restock=3)
    act(admin, approved, "refund", {"reference": "T"})
    today = date.today().isoformat()
    data = admin.get("/api/admin/reports/returns/", {"start": today, "end": today}).json()["data"]
    assert data["summary"]["refunded"] == 1 and data["summary"]["refunded_amount"] == 246_000
    assert data["summary"]["return_rate"] == 100.0
    assert data["table"]["rows"][0]["units"] == 3
    counters = admin.get("/api/admin/reports/overview/", {"start": today, "end": today}).json()["data"]["live"]
    assert counters["pending_returns"] == 0 and counters["returns_to_refund"] == 0
