from apps.installments.tests.conftest import CONTRACT_DAY, FIRST_DUE

BASE = "/api/admin/installments"


def test_requires_permission(db, client):
    assert client.get(f"{BASE}/plans/").status_code in (401, 403)


def test_plan_crud(admin, db):
    body = {"name": "طرح", "method": "flat", "monthly_percent": "2.50", "min_months": 3, "max_months": 12, "min_down_percent": "10", "rounding_unit": 1000}
    created = admin.post(f"{BASE}/plans/", body, format="json")
    assert created.status_code == 201, created.json()
    assert admin.get(f"{BASE}/plans/").json()["data"]["results"][0]["name"] == "طرح"


def test_create_collect_and_settle_through_the_api(admin, year, cash, customer, plan, phone):
    payload = {
        "party": customer.pk, "plan": plan.pk, "items": [{"product": phone.pk, "quantity": 1, "unit_price": 12_000_000}], "months": 6, "down_payment": 3_000_000,
        "down_payment_account": cash.account_id, "contract_date": CONTRACT_DAY.isoformat(), "first_due_date": FIRST_DUE.isoformat(),
        "guarantors": [{"name": "ضامن", "mobile": "09120000000"}],
    }
    created = admin.post(f"{BASE}/contracts/", payload, format="json")
    assert created.status_code == 201, created.json()
    data = created.json()["data"]
    assert data["total_payable"] == 10_080_000 and len(data["installments"]) == 6 and data["guarantors"][0]["name"] == "ضامن"
    assert data["items"][0]["quantity"] == 1
    contract_id = data["id"]

    paid = admin.post(f"{BASE}/contracts/{contract_id}/collect/", {"amount": 1_680_000, "date": FIRST_DUE.isoformat(), "account": cash.account_id}, format="json")
    assert paid.status_code == 200, paid.json()
    assert paid.json()["data"]["paid_total"] == 1_680_000

    quote = admin.get(f"{BASE}/contracts/{contract_id}/settlement-quote/").json()["data"]
    assert quote["payable"] == 7_950_000
    assert admin.get(f"{BASE}/contracts/{contract_id}/late-fee/?date=2026-06-02").json()["data"]["late_fee"] >= 0
    assert admin.get(f"{BASE}/contracts/{contract_id}/late-fee/?date=bad").status_code == 400

    settled = admin.post(f"{BASE}/contracts/{contract_id}/settle-early/", {"date": "2026-06-15", "account": cash.account_id}, format="json")
    assert settled.json()["data"]["status"] == "settled"
    assert admin.get(f"{BASE}/installments/?overdue=1").json()["data"]["results"] == []


def test_domain_errors_return_the_envelope(admin, year, cash, customer, plan, phone):
    payload = {
        "party": customer.pk, "plan": plan.pk, "items": [{"product": phone.pk, "quantity": 1, "unit_price": 12_000_000}], "months": 2, "down_payment": 3_000_000,
        "down_payment_account": cash.account_id, "contract_date": CONTRACT_DAY.isoformat(), "first_due_date": FIRST_DUE.isoformat(),
    }
    response = admin.post(f"{BASE}/contracts/", payload, format="json")
    assert response.status_code == 400 and response.json()["success"] is False
