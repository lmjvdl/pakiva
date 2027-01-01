from django.db.models import QuerySet
from django.utils import timezone

from apps.accounting.models import TaxSettings
from apps.accounting.services.tax import vat_included_in
from apps.documents import messages
from apps.documents.models import StoreProfile
from apps.installments.models import InstallmentContract
from apps.inventory.models import InStoreSale
from apps.orders.models import Order
from apps.treasury.models import BankAccount


def printable_banks() -> QuerySet[BankAccount]:
    return BankAccount.objects.filter(print_on_documents=True, is_active=True).order_by("name")


def bank_data(bank: BankAccount) -> dict[str, str]:
    return {"bank_name": bank.bank_name, "holder_name": bank.holder_name, "account_number": bank.account_number, "iban": bank.iban, "card_number": bank.card_number}


def store_data() -> dict[str, str]:
    profile = StoreProfile.load()
    return {
        "name": profile.name, "legal_name": profile.legal_name, "phone": profile.phone, "address": profile.address, "postal_code": profile.postal_code,
        "economic_code": profile.economic_code, "national_id": profile.national_id, "registration_number": profile.registration_number,
        "website": profile.website, "footer_note": profile.footer_note,
    }


def _tax() -> dict[str, object]:
    settings = TaxSettings.load()
    return {"enabled": settings.vat_enabled, "percent": str(settings.vat_percent)}


def _tax_amount(gross: int) -> int:
    settings = TaxSettings.load()
    return vat_included_in(gross, settings.vat_percent) if settings.vat_enabled and gross > 0 else 0


def _terms(profile: StoreProfile) -> list[str]:
    lines = [line.strip() for line in profile.contract_terms.splitlines() if line.strip()]
    return lines or list(messages.DEFAULT_CONTRACT_TERMS)


def contract_document(contract: InstallmentContract) -> dict[str, object]:
    """Everything the printed installment sheet needs: parties, goods, schedule, payment accounts and terms."""
    items = [{"title": i.sale.title, "color": i.sale.variant_label, "quantity": i.sale.quantity, "unit_price": i.sale.unit_price} for i in contract.items.select_related("sale")]
    schedule = [{"number": i.number, "due_date": i.due_date, "amount": i.amount, "paid_amount": i.paid_amount, "status": i.status} for i in contract.installments.order_by("number")]
    guarantors = [{"name": g.name, "mobile": g.mobile, "national_id": g.national_id, "address": g.address} for g in contract.guarantors.all()]
    return {
        "store": store_data(), "banks": [bank_data(b) for b in printable_banks()], "terms": _terms(StoreProfile.load()),
        "contract": {
            "number": contract.number, "date": contract.contract_date, "first_due_date": contract.first_due_date, "months": contract.months, "cash_price": contract.cash_price,
            "down_payment": contract.down_payment, "principal": contract.principal, "profit_total": contract.profit_total, "total_payable": contract.total_payable,
            "late_monthly_percent": str(contract.late_monthly_percent), "early_discount_percent": str(contract.early_discount_percent),
        },
        "buyer": {"name": contract.party.name, "mobile": contract.party.mobile, "national_id": contract.party.national_id},
        "items": items, "installments": schedule, "guarantors": guarantors,
    }


def _invoice(kind: str, number: str, issued_at, buyer: dict[str, str], lines: list[dict[str, object]], *, discount: int = 0, shipping: int = 0, total: int) -> dict[str, object]:
    return {
        "kind": kind, "store": store_data(), "banks": [bank_data(b) for b in printable_banks()], "tax": _tax(),
        "invoice": {"number": number, "date": issued_at, "discount": discount, "shipping": shipping, "total": total, "vat": _tax_amount(total)},
        "buyer": buyer, "lines": lines,
    }


def order_document(order: Order) -> dict[str, object]:
    lines = [
        {"title": i.title, "color": i.variant_label, "quantity": i.quantity, "unit_price": i.unit_price, "total": i.quantity * i.unit_price + i.insurance_cost, "insurance": i.insurance_cost}
        for i in order.items.all()
    ]
    buyer = {"name": order.receiver_name, "mobile": order.receiver_mobile, "address": f"{order.province}، {order.city}، {order.address_line}", "postal_code": order.postal_code}
    return _invoice("order", order.number, order.paid_at or order.created_at, buyer, lines, discount=order.discount_amount, shipping=order.shipping_cost, total=order.total)


def in_store_sale_document(sale: InStoreSale) -> dict[str, object]:
    total = sale.quantity * sale.unit_price
    line = {"title": sale.title, "color": sale.variant_label, "quantity": sale.quantity, "unit_price": sale.unit_price, "total": total, "insurance": 0}
    return _invoice("in_store_sale", f"S{sale.pk:07d}", sale.sold_at or timezone.now(), {"name": "", "mobile": "", "address": "", "postal_code": ""}, [line], total=total)

