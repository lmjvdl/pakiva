from datetime import date

import pytest
from rest_framework.test import APIClient

from apps.accounting.models import Account, FiscalYear
from apps.accounting.services.fiscal_year import create_fiscal_year
from apps.accounts.models import User

ENTRY_DATE = date(2026, 5, 1)  # inside Jalali 1405


@pytest.fixture
def year(db) -> FiscalYear:
    return create_fiscal_year(1405)


@pytest.fixture
def cash(db) -> Account:
    return Account.objects.get(code="1101")


@pytest.fixture
def sales(db) -> Account:
    return Account.objects.get(code="4101")


@pytest.fixture
def admin(db) -> APIClient:
    client = APIClient()
    client.force_authenticate(User.objects.create_superuser(username="root", password="pw-123456"))
    return client


@pytest.fixture
def money(year):
    """A cash box so over-the-counter sales have somewhere to book the money."""
    from apps.treasury.services.money_accounts import create_money_account
    from apps.treasury.models import CashBox

    return create_money_account(CashBox, {"name": "صندوق"})
