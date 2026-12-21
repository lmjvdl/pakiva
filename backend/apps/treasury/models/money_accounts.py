from decimal import Decimal

from django.db import models

from apps.common.models import TimeStampedModel


class CashBox(TimeStampedModel):
    """A physical cash drawer; it owns a dedicated ledger account under the cash group."""

    name = models.CharField(max_length=100, unique=True)
    account = models.OneToOneField("accounting.Account", on_delete=models.PROTECT, related_name="+")
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ("name",)

    def __str__(self) -> str:
        return self.name


class BankAccount(TimeStampedModel):
    """A bank account of the shop; it owns a dedicated ledger account under the banks group."""

    name = models.CharField(max_length=100, unique=True)
    bank_name = models.CharField(max_length=80, blank=True)
    account_number = models.CharField(max_length=40, blank=True)
    iban = models.CharField(max_length=26, blank=True)
    holder_name = models.CharField(max_length=120, blank=True)
    card_number = models.CharField(max_length=19, blank=True)
    print_on_documents = models.BooleanField(default=False, help_text="Shown on printed invoices and contract sheets as a payment account.")
    account = models.OneToOneField("accounting.Account", on_delete=models.PROTECT, related_name="+")
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ("name",)

    def __str__(self) -> str:
        return self.name


class PosTerminal(TimeStampedModel):
    """A card reader. Card sales sit in its in-transit account until the bank settles them."""

    name = models.CharField(max_length=100, unique=True)
    bank_account = models.ForeignKey(BankAccount, on_delete=models.PROTECT, related_name="terminals")
    fee_percent = models.DecimalField(max_digits=5, decimal_places=2, default=Decimal("0"))
    account = models.OneToOneField("accounting.Account", on_delete=models.PROTECT, related_name="+")
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ("name",)

    def __str__(self) -> str:
        return self.name
