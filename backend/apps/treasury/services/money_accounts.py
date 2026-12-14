from typing import Any

from django.db import transaction

from apps.accounting.models import Account, JournalLine
from apps.accounting.services.account import create_account
from apps.common.exceptions import DomainError
from apps.treasury import messages
from apps.treasury.models import BankAccount, CashBox, PosTerminal

CASH_GROUP, BANK_GROUP, POS_GROUP = "1101", "1102", "1103"


def _new_ledger_account(parent_code: str, name: str) -> Account:
    """Create the next free child account under a system group (codes are the parent code plus two digits)."""
    parent = Account.objects.select_for_update().get(code=parent_code)
    taken = list(parent.children.values_list("code", flat=True))
    number = 1
    while f"{parent_code}{number:02d}" in taken:
        number += 1
    return create_account({"code": f"{parent_code}{number:02d}", "name": name, "parent": parent, "kind": parent.kind, "nature": parent.nature})


def _rename(account: Account, name: str) -> None:
    if account.name != name:
        account.name = name
        account.save(update_fields=["name", "updated_at"])


@transaction.atomic
def create_money_account(model: type[CashBox] | type[BankAccount] | type[PosTerminal], data: dict[str, Any]) -> CashBox | BankAccount | PosTerminal:
    parent_code = {CashBox: CASH_GROUP, BankAccount: BANK_GROUP, PosTerminal: POS_GROUP}[model]
    account = _new_ledger_account(parent_code, data["name"])
    return model.objects.create(account=account, **data)


@transaction.atomic
def update_money_account(instance: CashBox | BankAccount | PosTerminal, data: dict[str, Any]) -> CashBox | BankAccount | PosTerminal:
    for field, value in data.items():
        setattr(instance, field, value)
    instance.save()
    _rename(instance.account, instance.name)
    instance.account.is_active = instance.is_active
    instance.account.save(update_fields=["is_active", "updated_at"])
    return instance


@transaction.atomic
def delete_money_account(instance: CashBox | BankAccount | PosTerminal) -> None:
    if JournalLine.objects.filter(account=instance.account).exists():
        raise DomainError(messages.MONEY_ACCOUNT_HAS_ENTRIES)
    account = instance.account
    instance.delete()
    account.delete()


def is_money_account(account: Account) -> bool:
    return (
        CashBox.objects.filter(account=account).exists()
        or BankAccount.objects.filter(account=account).exists()
        or PosTerminal.objects.filter(account=account).exists()
    )
