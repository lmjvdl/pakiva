from typing import Any

from django.db import transaction

from apps.accounting import messages
from apps.accounting.models import Account, JournalLine
from apps.common.exceptions import DomainError


def _check_parent(parent: Account | None) -> None:
    if parent is not None and JournalLine.objects.filter(account=parent).exists():
        raise DomainError(messages.ACCOUNT_PARENT_POSTED)


@transaction.atomic
def create_account(data: dict[str, Any]) -> Account:
    _check_parent(data.get("parent"))
    account = Account.objects.create(**data)
    if account.parent_id and account.parent.is_postable:
        account.parent.is_postable = False
        account.parent.save(update_fields=["is_postable", "updated_at"])
    return account


@transaction.atomic
def update_account(account: Account, data: dict[str, Any]) -> Account:
    has_entries = JournalLine.objects.filter(account=account).exists()
    if has_entries and any(data.get(field, getattr(account, field)) != getattr(account, field) for field in ("nature", "kind", "parent")):
        raise DomainError(messages.ACCOUNT_LOCKED_FIELDS)
    for field, value in data.items():
        setattr(account, field, value)
    account.save()
    return account


@transaction.atomic
def delete_account(account: Account) -> None:
    if account.is_system:
        raise DomainError(messages.ACCOUNT_SYSTEM)
    if account.children.exists():
        raise DomainError(messages.ACCOUNT_HAS_CHILDREN)
    if JournalLine.objects.filter(account=account).exists():
        raise DomainError(messages.ACCOUNT_HAS_ENTRIES)
    account.delete()
