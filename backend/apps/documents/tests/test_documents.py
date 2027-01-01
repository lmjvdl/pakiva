from io import BytesIO

from PIL import Image
from django.core.files.uploadedfile import SimpleUploadedFile

from apps.documents import messages
from apps.documents.models import StoreProfile
from apps.inventory.services.in_store_sale import record_in_store_sale
from apps.accounting.tests.test_posting import pending_order
from apps.treasury.models import BankAccount
from apps.treasury.services.money_accounts import create_money_account

BASE = "/api/admin/documents"


def png_bytes() -> bytes:
    buffer = BytesIO()
    Image.new("RGB", (4, 4)).save(buffer, format="PNG")
    return buffer.getvalue()


def test_requires_permission(db, client):
    assert client.get(f"{BASE}/store-profile/").status_code in (401, 403)


def test_store_profile_save_and_logo(admin, db):
    response = admin.put(f"{BASE}/store-profile/", {"name": "هوم‌پلاس", "phone": "021", "logo": SimpleUploadedFile("logo.png", png_bytes(), content_type="image/png")}, format="multipart")
    assert response.status_code == 200, response.json()
    assert response.json()["message"] == messages.PROFILE_SAVED
    assert StoreProfile.load().logo.name.endswith(".webp")
    assert admin.get(f"{BASE}/store-profile/").json()["data"]["name"] == "هوم‌پلاس"


def test_contract_document_has_schedule_banks_and_terms(admin, contract):
    bank = create_money_account(BankAccount, {"name": "ملت", "bank_name": "ملت", "account_number": "123", "iban": "IR12", "holder_name": "فروشگاه"})
    bank.print_on_documents = True
    bank.save()
    create_money_account(BankAccount, {"name": "مخفی"})  # not printed
    data = admin.get(f"{BASE}/contracts/{contract.pk}/").json()["data"]
    assert len(data["installments"]) == 6 and data["installments"][0]["amount"] == 1_680_000
    assert data["contract"]["total_payable"] == 10_080_000 and data["buyer"]["name"] == "علی"
    assert [b["account_number"] for b in data["banks"]] == ["123"]
    assert len(data["terms"]) == len(messages.DEFAULT_CONTRACT_TERMS)
    assert data["items"][0]["quantity"] == 1


def test_custom_terms_replace_defaults(admin, contract):
    profile = StoreProfile.load()
    profile.contract_terms = "بند یک\n\nبند دو"
    profile.save()
    assert admin.get(f"{BASE}/contracts/{contract.pk}/").json()["data"]["terms"] == ["بند یک", "بند دو"]


def test_order_invoice(admin, db):
    order = pending_order()
    data = admin.get(f"{BASE}/orders/{order.pk}/").json()["data"]
    assert data["kind"] == "order"
    assert data["invoice"]["number"] == order.number and data["invoice"]["total"] == order.total
    assert data["buyer"]["name"] == order.receiver_name and data["tax"]["enabled"] is False


def test_in_store_sale_invoice_extracts_vat_when_enabled(admin, year, phone):
    from apps.accounting.models import TaxSettings

    settings = TaxSettings.load()
    settings.vat_enabled = True
    settings.save()
    sale = record_in_store_sale(product_id=phone.pk, variant_id=None, quantity=1, unit_price=11_000_000)
    data = admin.get(f"{BASE}/in-store-sales/{sale.pk}/").json()["data"]
    assert data["invoice"]["total"] == 11_000_000 and data["invoice"]["vat"] == 1_000_000
    assert data["lines"][0]["quantity"] == 1
