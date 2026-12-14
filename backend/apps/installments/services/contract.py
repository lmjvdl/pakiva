from dataclasses import dataclass
from datetime import date
from decimal import Decimal
from uuid import uuid4

from django.db import transaction

from apps.accounting.models import Account, JournalEntry, Party
from apps.accounting.services.journal import LineInput, post_entry
from apps.accounting.services.tax import vat_of_sale
from apps.accounts.models import User
from apps.common.exceptions import DomainError
from apps.inventory.services.in_store_sale import record_in_store_sale
from apps.installments import messages
from apps.installments.models import ContractItem, Guarantor, Installment, InstallmentContract, InstallmentPlan
from apps.installments.services.schedule import build_schedule
from apps.installments.validators.national_id import is_valid_national_id

RECEIVABLES, SALES, VAT_PAYABLE, UNEARNED, COGS, INVENTORY = "1105", "4101", "2103", "2104", "5101", "1109"


@dataclass(frozen=True)
class ItemInput:
    product_id: int
    quantity: int
    unit_price: int
    variant_id: int | None = None
    serial: str = ""


def _acc(code: str) -> Account:
    return Account.objects.get(code=code)


def _validate_terms(party: Party, plan: InstallmentPlan, months: int, cash_price: int, down_payment: int) -> None:
    if not plan.is_active:
        raise DomainError(messages.PLAN_INACTIVE)
    if not plan.min_months <= months <= plan.max_months:
        raise DomainError(messages.MONTHS_OUT_OF_RANGE)
    if not is_valid_national_id(party.national_id):
        raise DomainError(messages.NATIONAL_ID_REQUIRED)
    if not 0 <= down_payment < cash_price:
        raise DomainError(messages.DOWN_PAYMENT_TOO_HIGH)
    if Decimal(down_payment) * 100 < Decimal(cash_price) * plan.min_down_percent:
        raise DomainError(messages.DOWN_PAYMENT_TOO_LOW)


def _post_sale(party: Party, contract_date: date, cash_price: int, profit: int, cost: int, label: str, user: User | None) -> JournalEntry:
    """Credit sale at the cash price; the installment profit waits in the unearned-profit account."""
    vat = vat_of_sale(cash_price)
    lines = [LineInput(_acc(RECEIVABLES), debit=cash_price + profit, party=party), LineInput(_acc(SALES), credit=cash_price - vat)]
    if vat:
        lines.append(LineInput(_acc(VAT_PAYABLE), credit=vat))
    if profit:
        lines.append(LineInput(_acc(UNEARNED), credit=profit))
    if cost:
        lines += [LineInput(_acc(COGS), debit=cost), LineInput(_acc(INVENTORY), credit=cost)]
    return post_entry(entry_date=contract_date, description=label, lines=lines, user=user)


@transaction.atomic
def create_contract(
    *, party: Party, plan: InstallmentPlan, items: list[ItemInput], months: int, down_payment: int, down_payment_account: Account | None,
    contract_date: date, first_due_date: date, guarantors: list[dict[str, str]] | None = None, note: str = "", user: User | None = None,
) -> InstallmentContract:
    """Sell goods on installments: stock leaves, the sale and the unearned profit are booked, the down payment is collected."""
    from apps.treasury.models import VoucherKind
    from apps.treasury.services.voucher import create_voucher

    if not items:
        raise DomainError(messages.ITEMS_REQUIRED)
    if down_payment > 0 and down_payment_account is None:
        raise DomainError(messages.DOWN_PAYMENT_ACCOUNT_REQUIRED)
    cash_price = sum(item.quantity * item.unit_price for item in items)
    _validate_terms(party, plan, months, cash_price, down_payment)
    sales = [
        record_in_store_sale(product_id=i.product_id, variant_id=i.variant_id, quantity=i.quantity, unit_price=i.unit_price, actor=user, serial=i.serial, post=False)
        for i in items
    ]
    cost = sum(sale.quantity * sale.cost_price for sale in sales)
    principal = cash_price - down_payment
    rows = build_schedule(principal=principal, months=months, method=plan.method, monthly_percent=plan.monthly_percent, first_due=first_due_date, rounding_unit=plan.rounding_unit)
    profit = sum(row.profit_part for row in rows)
    entry = _post_sale(party, contract_date, cash_price, profit, cost, "فروش اقساطی", user)
    contract = InstallmentContract.objects.create(
        number=uuid4().hex[:20], party=party, plan=plan, contract_date=contract_date, first_due_date=first_due_date, months=months, method=plan.method,
        monthly_percent=plan.monthly_percent, rounding_unit=plan.rounding_unit, grace_days=plan.grace_days, late_monthly_percent=plan.late_monthly_percent,
        late_cap_percent=plan.late_cap_percent, early_discount_percent=plan.early_discount_percent, cash_price=cash_price, down_payment=down_payment,
        principal=principal, profit_total=profit, total_payable=principal + profit, sale_entry=entry, note=note, created_by=user,
    )
    contract.number = f"IC{contract.pk:07d}"
    contract.save(update_fields=["number"])
    ContractItem.objects.bulk_create(ContractItem(contract=contract, sale=sale) for sale in sales)
    Installment.objects.bulk_create(
        Installment(contract=contract, number=row.number, due_date=row.due_date, amount=row.amount, principal_part=row.principal_part, profit_part=row.profit_part) for row in rows
    )
    Guarantor.objects.bulk_create(Guarantor(contract=contract, **data) for data in (guarantors or []))
    if down_payment:
        create_voucher(
            kind=VoucherKind.RECEIPT, entry_date=contract_date, amount=down_payment, account=down_payment_account, party=party,
            description=f"پیش‌پرداخت قرارداد {contract.number}", user=user,
        )
    return contract
