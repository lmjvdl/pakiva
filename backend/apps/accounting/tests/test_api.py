from apps.accounting.models import Account
from apps.accounting.tests.conftest import ENTRY_DATE

BASE = "/api/admin/accounting"


def lines(cash, sales, amount=1000):
    return [{"account": cash.pk, "debit": amount}, {"account": sales.pk, "credit": amount}]


def test_requires_permission(db, client):
    assert client.get(f"{BASE}/accounts/").status_code in (401, 403)


def test_manual_entry_and_reverse_flow(admin, year, cash, sales):
    created = admin.post(f"{BASE}/entries/", {"date": ENTRY_DATE.isoformat(), "description": "افتتاحیه", "lines": lines(cash, sales)}, format="json")
    assert created.status_code == 201, created.json()
    entry = created.json()["data"]
    assert entry["number"] == 1 and entry["total"] == 1000 and len(entry["lines"]) == 2
    reversed_ = admin.post(f"{BASE}/entries/{entry['id']}/reverse/", {"date": ENTRY_DATE.isoformat(), "reason": "اشتباه"}, format="json")
    assert reversed_.status_code == 201
    assert admin.post(f"{BASE}/entries/{entry['id']}/reverse/", {"date": ENTRY_DATE.isoformat(), "reason": "x"}, format="json").status_code == 400
    assert admin.get(f"{BASE}/entries/{entry['id']}/").json()["data"]["is_reversed"] is True


def test_unbalanced_entry_returns_persian_error(admin, year, cash, sales):
    bad = [{"account": cash.pk, "debit": 10}, {"account": sales.pk, "credit": 9}]
    response = admin.post(f"{BASE}/entries/", {"date": ENTRY_DATE.isoformat(), "description": "x", "lines": bad}, format="json")
    assert response.status_code == 400 and "برابر" in response.json()["message"]


def test_entries_cannot_be_edited_or_deleted(admin, year, cash, sales):
    entry_id = admin.post(f"{BASE}/entries/", {"date": ENTRY_DATE.isoformat(), "description": "x", "lines": lines(cash, sales)}, format="json").json()["data"]["id"]
    assert admin.delete(f"{BASE}/entries/{entry_id}/").status_code == 405
    assert admin.patch(f"{BASE}/entries/{entry_id}/", {"description": "y"}, format="json").status_code == 405


def test_fiscal_year_create_lock_and_trial_balance(admin, db, cash, sales):
    created = admin.post(f"{BASE}/fiscal-years/", {"year": 1405}, format="json")
    assert created.status_code == 201
    year_id = created.json()["data"]["id"]
    assert admin.post(f"{BASE}/fiscal-years/", {"year": 1405}, format="json").status_code == 400
    admin.post(f"{BASE}/entries/", {"date": ENTRY_DATE.isoformat(), "description": "x", "lines": lines(cash, sales)}, format="json")
    report = admin.get(f"{BASE}/fiscal-years/{year_id}/trial-balance/").json()["data"]
    assert report["total_debit"] == report["total_credit"] == 1000
    assert admin.post(f"{BASE}/fiscal-years/{year_id}/lock/", {"locked_until": ENTRY_DATE.isoformat()}, format="json").status_code == 200
    blocked = admin.post(f"{BASE}/entries/", {"date": ENTRY_DATE.isoformat(), "description": "x", "lines": lines(cash, sales)}, format="json")
    assert blocked.status_code == 400


def test_account_rules(admin, year, cash, sales):
    created = admin.post(f"{BASE}/accounts/", {"code": "6201", "name": "اجاره", "parent": Account.objects.get(code="61").pk, "kind": "expense", "nature": "debit"}, format="json")
    assert created.status_code == 201, created.json()
    assert admin.post(f"{BASE}/accounts/", {"code": "6201", "name": "تکراری", "kind": "expense", "nature": "debit"}, format="json").status_code == 400
    assert admin.delete(f"{BASE}/accounts/{cash.pk}/").status_code == 400  # system account
    new_id = created.json()["data"]["id"]
    assert admin.delete(f"{BASE}/accounts/{new_id}/").status_code == 200


def test_account_with_entries_is_locked(admin, year, cash, sales):
    admin.post(f"{BASE}/entries/", {"date": ENTRY_DATE.isoformat(), "description": "x", "lines": lines(cash, sales)}, format="json")
    response = admin.patch(f"{BASE}/accounts/{cash.pk}/", {"nature": "credit"}, format="json")
    assert response.status_code == 400
    assert admin.patch(f"{BASE}/accounts/{cash.pk}/", {"name": "صندوق مرکزی"}, format="json").status_code == 200


def test_blank_lock_date_unlocks_year(admin, year):
    admin.post(f"{BASE}/fiscal-years/{year.pk}/lock/", {"locked_until": ENTRY_DATE.isoformat()}, format="json")
    response = admin.post(f"{BASE}/fiscal-years/{year.pk}/lock/", {"locked_until": ""}, format="json")
    assert response.status_code == 200 and response.json()["data"]["locked_until"] is None
