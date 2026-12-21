from datetime import date, timedelta

import pytest
from django.utils import timezone
from rest_framework.test import APIClient

from apps.accounts.models import User
from apps.catalog.tests.factories import ProductFactory
from apps.orders.models import OrderStatus
from apps.reports.services.periods import bucket_label, bucket_start
from apps.reports.tests.conftest import at, make_order

RANGE = {"start": (timezone.localdate() - timedelta(days=6)).isoformat(), "end": timezone.localdate().isoformat()}


@pytest.mark.django_db
def test_profit_math_excludes_unpaid_and_passthrough(admin, customer) -> None:
    make_order(customer, paid_at=at(1))
    make_order(customer, paid_at=None, status=OrderStatus.PENDING_PAYMENT, number="PK900000001")
    make_order(customer, paid_at=at(1), status=OrderStatus.CANCELLED, number="PK900000002")
    data = admin.get("/api/admin/reports/sales/", RANGE).json()["data"]
    summary = data["summary"]
    assert summary["revenue"] == 240_000 and summary["cost"] == 150_000 and summary["profit"] == 90_000
    assert summary["orders"] == 1 and summary["units"] == 3 and summary["discount"] == 60_000 and summary["margin"] == 37.5


@pytest.mark.django_db
def test_pickup_orders_count_as_in_store_sales(admin, customer) -> None:
    make_order(customer, paid_at=at(1))
    pickup = make_order(customer, paid_at=at(1), number="PK900000003")
    pickup.shipping_is_pickup = True
    pickup.save(update_fields=["shipping_is_pickup"])
    summary = admin.get("/api/admin/reports/sales/", RANGE).json()["data"]["summary"]
    assert summary["revenue"] == 480_000 and summary["profit"] == 180_000
    assert summary["store_revenue"] == 240_000 and summary["store_profit"] == 90_000


@pytest.mark.django_db
def test_series_is_zero_filled(admin, customer) -> None:
    make_order(customer, paid_at=at(2))
    series = admin.get("/api/admin/reports/sales/", RANGE).json()["data"]["series"]
    assert len(series) == 7 and sum(row["revenue"] for row in series) == 240_000
    assert sum(1 for row in series if row["revenue"] == 0) == 6


@pytest.mark.django_db
def test_monthly_grouping_uses_jalali_months(admin, customer) -> None:
    make_order(customer, paid_at=at(0))
    params = {"start": (timezone.localdate() - timedelta(days=70)).isoformat(), "end": timezone.localdate().isoformat(), "granularity": "month"}
    series = admin.get("/api/admin/reports/sales/", params).json()["data"]["series"]
    assert 2 <= len(series) <= 4 and any(row["revenue"] for row in series)
    assert series[-1]["label"].split()[0] in ("فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور", "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند")


@pytest.mark.django_db
def test_jalali_range_params_and_validation(admin, customer) -> None:
    ok = admin.get("/api/admin/reports/sales/", {"start_j": "1403-01-01", "end_j": "1403-01-31"})
    assert ok.status_code == 200 and ok.json()["data"]["range"]["start"] == "2024-03-20"
    assert admin.get("/api/admin/reports/sales/", {"start_j": "1403-13-01", "end_j": "1403-01-31"}).status_code == 400
    assert admin.get("/api/admin/reports/sales/", {"start": "2025-02-01", "end": "2025-01-01"}).status_code == 400
    assert admin.get("/api/admin/reports/sales/", {"start": "2000-01-01", "end": "2025-01-01"}).status_code == 400


def test_bucket_helpers() -> None:
    assert bucket_start(date(2024, 3, 20), "month") == date(2024, 3, 20)
    assert bucket_start(date(2024, 4, 5), "month") == date(2024, 3, 20)
    assert bucket_start(date(2024, 3, 23), "week").weekday() == 5
    assert bucket_label(date(2024, 3, 20), "month") == "فروردین 1403"


@pytest.mark.django_db
def test_breakdowns_and_discount_report(admin, customer) -> None:
    make_order(customer, paid_at=at(1), sku="A", title="الف", brand="برند۱")
    make_order(customer, paid_at=at(1), sku="B", title="ب", brand="برند۲", unit=100_000, original=100_000)
    products = admin.get("/api/admin/reports/products/", RANGE).json()["data"]["table"]["rows"]
    assert [r["sku"] for r in products] == ["B", "A"] or {r["sku"] for r in products} == {"A", "B"}
    brands = admin.get("/api/admin/reports/brands/", RANGE).json()["data"]["table"]["rows"]
    assert {r["brand_name"] for r in brands} == {"برند۱", "برند۲"}
    discounts = admin.get("/api/admin/reports/discounts/", RANGE).json()["data"]
    assert discounts["summary"]["discount_given"] == 60_000 and [r["sku"] for r in discounts["table"]["rows"]] == ["A"]


@pytest.mark.django_db
def test_owners_report_splits_sales_and_profit(admin, customer) -> None:
    make_order(customer, paid_at=at(1), sku="A", owner="مالک الف", qty=2, unit=100_000, cost=60_000)
    make_order(customer, paid_at=at(1), sku="B", owner="مالک ب", qty=1, unit=50_000, cost=20_000)
    rows = {r["owner_name"]: r for r in admin.get("/api/admin/reports/owners/", RANGE).json()["data"]["table"]["rows"]}
    assert rows["مالک الف"]["revenue"] == 200_000 and rows["مالک الف"]["profit"] == 80_000
    assert rows["مالک ب"]["revenue"] == 50_000 and rows["مالک ب"]["profit"] == 30_000


@pytest.mark.django_db
def test_overview_has_deltas_and_live_counters(admin, customer) -> None:
    make_order(customer, paid_at=at(1))
    data = admin.get("/api/admin/reports/overview/", RANGE).json()["data"]
    assert data["summary"]["aov"] == 240_000 and data["deltas"]["revenue"] is None
    assert data["live"]["orders_to_process"] == 1


@pytest.mark.django_db
def test_overview_surfaces_pending_community_items_and_negative_review_points(admin, customer) -> None:
    from apps.catalog.tests.factories import ProductFactory
    from apps.common.models import ModerationStatus
    from apps.reviews.models import Review

    product_a, product_b = ProductFactory(), ProductFactory()
    Review.objects.create(product=product_a, user=customer, rating=2, cons=["بسته‌بندی ضعیف"], status=ModerationStatus.PENDING)
    Review.objects.create(product=product_b, user=customer, rating=5, cons=[], status=ModerationStatus.APPROVED)
    data = admin.get("/api/admin/reports/overview/", RANGE).json()["data"]
    assert data["live"]["pending_reviews"] == 1
    assert data["community"]["reviews_total"] == 1 and data["community"]["avg_rating"] == 5.0
    assert data["community"]["recent_negative_points"][0]["cons"] == ["بسته‌بندی ضعیف"]


@pytest.mark.django_db
def test_customers_new_vs_returning(admin, customer) -> None:
    other = User.objects.create(username="09121110001", mobile="09121110001")
    make_order(customer, paid_at=at(60), number="PK800000001")
    make_order(customer, paid_at=at(1))
    make_order(other, paid_at=at(1))
    summary = admin.get("/api/admin/reports/customers/", RANGE).json()["data"]["summary"]
    assert summary["buyers"] == 2 and summary["returning"] == 1 and summary["new_buyers"] == 1


@pytest.mark.django_db
def test_inventory_report(admin, settings) -> None:
    settings.LOW_STOCK_THRESHOLD = 5
    ProductFactory(stock=2, cost_price=1000, price=2000)
    ProductFactory(stock=0)
    ProductFactory(stock=50, cost_price=1000, price=2000)
    data = admin.get("/api/admin/reports/inventory/").json()["data"]
    assert data["summary"]["low_stock"] == 1 and data["summary"]["out_of_stock"] == 1
    assert data["summary"]["cost_value"] == 52 * 1000 + 0


@pytest.mark.django_db
def test_csv_export_is_excel_safe(admin, customer) -> None:
    make_order(customer, paid_at=at(1), title="=HYPERLINK(1)", sku="X")
    response = admin.get("/api/admin/reports/products/", {**RANGE, "export": "csv"})
    body = response.content.decode("utf-8")
    assert response["Content-Type"].startswith("text/csv") and body.startswith("﻿")
    assert "محصول" in body and "'=HYPERLINK(1)" in body


@pytest.mark.django_db
def test_permissions_cost_reports_are_restricted(customer) -> None:
    from apps.permissions.models import Permission
    from apps.permissions.services.sync import sync_permissions
    from apps.rbac.models import Role, UserRole
    from apps.reports.codenames import REPORT_VIEW

    sync_permissions()
    staff = User.objects.create_user(username="staff", password="pw-123456")
    role = Role.objects.create(slug="analyst", title="تحلیلگر")
    role.permissions.set(Permission.objects.filter(codename=REPORT_VIEW))
    UserRole.objects.create(user=staff, role=role)
    api = APIClient()
    api.force_authenticate(staff)
    assert api.get("/api/admin/reports/customers/", RANGE).status_code == 200
    assert api.get("/api/admin/reports/sales/", RANGE).status_code == 403
    assert api.get("/api/admin/reports/inventory/").status_code == 403
    anonymous = APIClient()
    assert anonymous.get("/api/admin/reports/overview/").status_code in (401, 403)
    plain = APIClient()
    plain.force_authenticate(customer)
    assert plain.get("/api/admin/reports/customers/", RANGE).status_code == 403


@pytest.mark.django_db
def test_live_counters_ignore_answered_tickets_and_feedback(customer) -> None:
    from django.utils import timezone

    from apps.feedback.models import Feedback, FeedbackStatus
    from apps.reports.selectors.others import live_counters
    from apps.tickets.models import Department, Ticket, TicketStatus

    department = Department.objects.create(name="پشتیبانی")
    for number, status in enumerate((TicketStatus.OPEN, TicketStatus.CUSTOMER_REPLY, TicketStatus.ANSWERED, TicketStatus.CLOSED)):
        Ticket.objects.create(number=f"T{number}", user=customer, department=department, subject="s", status=status, last_activity_at=timezone.now())
    Feedback.objects.create(user=customer, kind="suggestion", code="FB1", message="m", status=FeedbackStatus.NEW)
    Feedback.objects.create(user=customer, kind="suggestion", code="FB2", message="m", status=FeedbackStatus.NEW, response="ok", responded_at=timezone.now())
    counters = live_counters()
    assert counters["open_tickets"] == 2
    assert counters["new_feedback"] == 1


@pytest.mark.django_db
def test_every_paid_stage_counts_and_cancelled_or_unpaid_never_do(admin, customer) -> None:
    for number, status in enumerate((OrderStatus.PAID, OrderStatus.PROCESSING, OrderStatus.PACKING, OrderStatus.SHIPPED, OrderStatus.DELIVERED), start=1):
        make_order(customer, paid_at=at(1), status=status, number=f"PK80000000{number}")
    make_order(customer, paid_at=at(1), status=OrderStatus.CANCELLED, number="PK800000009")
    summary = admin.get("/api/admin/reports/sales/", RANGE).json()["data"]["summary"]
    assert summary["orders"] == 5 and summary["revenue"] == 5 * 240_000
