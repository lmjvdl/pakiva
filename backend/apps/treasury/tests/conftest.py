from datetime import date

import pytest
from rest_framework.test import APIClient

from apps.accounting.models import Account, Party, PartyKind
from apps.accounting.services.fiscal_year import create_fiscal_year
from apps.accounts.models import User
from apps.treasury.models import BankAccount, CashBox, PosTerminal
from apps.treasury.services.money_accounts import create_money_account

DAY = date(2026, 5, 1)


@pytest.fixture
def year(db):
    return create_fiscal_year(1405)


@pytest.fixture
def cash_box(year) -> CashBox:
    return create_money_account(CashBox, {"name": "صندوق فروشگاه"})


@pytest.fixture
def bank(year) -> BankAccount:
    return create_money_account(BankAccount, {"name": "ملت", "bank_name": "ملت"})


@pytest.fixture
def pos(bank) -> PosTerminal:
    from decimal import Decimal

    return create_money_account(PosTerminal, {"name": "پوز ۱", "bank_account": bank, "fee_percent": Decimal("0.50")})


@pytest.fixture
def customer(db) -> Party:
    return Party.objects.create(name="علی", kind=PartyKind.CUSTOMER)


@pytest.fixture
def supplier(db) -> Party:
    return Party.objects.create(name="تأمین", kind=PartyKind.SUPPLIER)


@pytest.fixture
def expense(db) -> Account:
    return Account.objects.get(code="6107")


@pytest.fixture
def admin(db) -> APIClient:
    client = APIClient()
    client.force_authenticate(User.objects.create_superuser(username="root", password="pw-123456"))
    return client
