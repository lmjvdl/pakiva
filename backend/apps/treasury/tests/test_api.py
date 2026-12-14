from apps.accounting.models import Account
from apps.treasury.tests.conftest import DAY

BASE = "/api/admin/treasury"
ACC = "/api/admin/accounting"


def test_requires_permission(db, client):
    assert client.get(f"{BASE}/cash-boxes/").status_code in (401, 403)


def test_cash_box_crud_creates_ledger_account(admin, year):
    created = admin.post(f"{BASE}/cash-boxes/", {"name": "صندوق ۱"}, format="json")
    assert created.status_code == 201, created.json()
    data = created.json()["data"]
    assert data["account_code"] == "110101" and data["balance"] == 0
    assert admin.delete(f"{BASE}/cash-boxes/{data['id']}/").status_code == 200
    assert not Account.objects.filter(code="110101").exists()


def test_receipt_flow_and_party_statement(admin, cash_box, customer):
    created = admin.post(f"{BASE}/vouchers/", {
        "kind": "receipt", "date": DAY.isoformat(), "amount": 2500, "account": cash_box.account_id, "party": customer.pk,
    }, format="json")
    assert created.status_code == 201, created.json()
    voucher = created.json()["data"]
    assert voucher["party_name"] == "علی" and voucher["entry_number"] == 1
    statement = admin.get(f"{ACC}/parties/{customer.pk}/statement/").json()["data"]
    assert statement[0]["credit"] == 2500 and statement[0]["balance"] == -2500
    assert admin.get(f"{ACC}/parties/").json()["data"]["results"][0]["balance"] == -2500
    assert admin.post(f"{BASE}/vouchers/{voucher['id']}/reverse/", {"date": DAY.isoformat(), "reason": "x"}, format="json").status_code == 201
    assert admin.post(f"{BASE}/vouchers/{voucher['id']}/reverse/", {"date": DAY.isoformat(), "reason": "x"}, format="json").status_code == 400


def test_invalid_voucher_gives_persian_message(admin, cash_box):
    response = admin.post(f"{BASE}/vouchers/", {"kind": "payment", "date": DAY.isoformat(), "amount": 5, "account": cash_box.account_id}, format="json")
    assert response.status_code == 400 and "طرف‌حساب" in response.json()["message"]


def test_pos_settle_and_bank_reconcile_endpoints(admin, pos, bank):
    admin.post(f"{BASE}/vouchers/", {
        "kind": "receipt", "date": DAY.isoformat(), "amount": 10_000, "account": pos.account_id,
        "counter_account": Account.objects.get(code="4101").pk,
    }, format="json")
    settled = admin.post(f"{BASE}/vouchers/settle-pos/", {"terminal": pos.pk, "date": DAY.isoformat(), "amount": 10_000}, format="json")
    assert settled.status_code == 201 and settled.json()["data"]["fee"] == 50
    lines = admin.get(f"{BASE}/bank-accounts/{bank.pk}/lines/").json()["data"]
    assert lines["summary"]["book_balance"] == 9_950 and len(lines["lines"]) == 1
    marked = admin.post(f"{BASE}/bank-accounts/{bank.pk}/reconcile/", {"line_ids": [lines["lines"][0]["id"]], "reconciled": True}, format="json")
    assert marked.json()["data"]["reconciled_balance"] == 9_950
    only_open = admin.get(f"{BASE}/bank-accounts/{bank.pk}/lines/?reconciled=false").json()["data"]
    assert only_open["lines"] == []


def test_money_account_pick_list(admin, cash_box, bank, pos):
    names = {row["name"]: row["kind"] for row in admin.get(f"{BASE}/money-accounts/").json()["data"]}
    assert names == {"صندوق فروشگاه": "cash", "ملت": "bank", "پوز ۱": "pos", "اقساط اعتباری (اسنپ‌پی، دیجی‌پی و ...)": "bnpl"}
