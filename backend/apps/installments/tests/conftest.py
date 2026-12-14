from datetime import date
from decimal import Decimal

import pytest
from rest_framework.test import APIClient

from apps.accounts.models import User

from apps.accounting.models import FiscalYear, Party, PartyKind
from apps.accounting.selectors.balances import trial_balance
from apps.accounting.services.fiscal_year import create_fiscal_year
from apps.catalog.tests.factories import ProductFactory
from apps.inventory.models import MovementKind
from apps.inventory.services.stock import change_stock
from apps.installments.models import InstallmentPlan
from apps.installments.services.contract import ItemInput, create_contract
from apps.treasury.models import CashBox
from apps.treasury.services.money_accounts import create_money_account

CONTRACT_DAY = date(2026, 5, 1)
FIRST_DUE = date(2026, 6, 1)
VALID_NATIONAL_ID = "0499370899"


@pytest.fixture
def year(db) -> FiscalYear:
    return create_fiscal_year(1405)


@pytest.fixture
def cash(year) -> CashBox:
    return create_money_account(CashBox, {"name": "صندوق"})


@pytest.fixture
def customer(db) -> Party:
    return Party.objects.create(name="علی", kind=PartyKind.CUSTOMER, national_id=VALID_NATIONAL_ID, mobile="09121234567")


@pytest.fixture
def plan(db) -> InstallmentPlan:
    return InstallmentPlan.objects.create(
        name="شش ماهه", monthly_percent=Decimal("2"), min_months=3, max_months=12, min_down_percent=Decimal("20"), rounding_unit=1000, grace_days=0,
        late_monthly_percent=Decimal("3"), late_cap_percent=Decimal("20"), early_discount_percent=Decimal("50"),
    )


@pytest.fixture
def phone(db):
    product = ProductFactory(stock=0, price=12_000_000, cost_price=9_000_000)
    change_stock(product_id=product.pk, delta=5, kind=MovementKind.INITIAL)
    product.refresh_from_db()
    return product


@pytest.fixture
def contract(year, cash, customer, plan, phone):
    return create_contract(
        party=customer, plan=plan, items=[ItemInput(product_id=phone.pk, quantity=1, unit_price=12_000_000)], months=6, down_payment=3_000_000,
        down_payment_account=cash.account, contract_date=CONTRACT_DAY, first_due_date=FIRST_DUE,
    )


def balances() -> dict[str, tuple[int, int]]:
    rows = trial_balance(fiscal_year_id=FiscalYear.objects.get().pk)
    return {row.account.code: (row.debit, row.credit) for row in rows}


def net(code: str) -> int:
    debit, credit = balances().get(code, (0, 0))
    return debit - credit


def balanced() -> bool:
    values = balances().values()
    return sum(d for d, _ in values) == sum(c for _, c in values)




@pytest.fixture
def admin(db) -> APIClient:
    client = APIClient()
    client.force_authenticate(User.objects.create_superuser(username="root", password="pw-123456"))
    return client
