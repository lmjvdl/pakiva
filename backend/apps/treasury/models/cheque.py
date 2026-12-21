from django.conf import settings
from django.db import models
from django.db.models import Q

from apps.common.models import TimeStampedModel


class ChequeDirection(models.TextChoices):
    RECEIVED = "received", "دریافتی"
    ISSUED = "issued", "پرداختی"


class ChequeKind(models.TextChoices):
    CHEQUE = "cheque", "چک"
    PROMISSORY = "promissory", "سفته"


class ChequeStatus(models.TextChoices):
    IN_HAND = "in_hand", "در دست"
    DEPOSITED = "deposited", "واگذار شده به بانک"
    CLEARED = "cleared", "وصول شده"
    BOUNCED = "bounced", "برگشتی"
    ENDORSED = "endorsed", "خرج شده"
    RETURNED = "returned", "عودت داده شده"
    ISSUED = "issued", "صادر شده"
    PAID = "paid", "پاس شده"
    CANCELLED = "cancelled", "ابطال شده"


class Cheque(TimeStampedModel):
    """A cheque or promissory note, received from a customer or issued to a supplier. Status changes only through the service."""

    direction = models.CharField(max_length=10, choices=ChequeDirection.choices, db_index=True)
    kind = models.CharField(max_length=12, choices=ChequeKind.choices, default=ChequeKind.CHEQUE)
    status = models.CharField(max_length=12, choices=ChequeStatus.choices, db_index=True)
    number = models.CharField(max_length=30)
    sayad_id = models.CharField(max_length=16, blank=True)
    bank_name = models.CharField(max_length=80, blank=True)
    holder_name = models.CharField(max_length=150, blank=True, help_text="Drawer (received cheques) or payee (issued cheques).")
    party = models.ForeignKey("accounting.Party", on_delete=models.PROTECT, related_name="cheques")
    amount = models.BigIntegerField()
    issue_date = models.DateField()
    due_date = models.DateField(db_index=True)
    bank_account = models.ForeignKey("treasury.BankAccount", null=True, blank=True, on_delete=models.PROTECT, related_name="cheques")
    endorsed_to = models.ForeignKey("accounting.Party", null=True, blank=True, on_delete=models.PROTECT, related_name="+")
    counter_account = models.ForeignKey("accounting.Account", on_delete=models.PROTECT, related_name="+", help_text="Account the cheque settles (customer receivable, installments, supplier payable).")
    description = models.CharField(max_length=300, blank=True)
    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL, related_name="+")

    class Meta:
        ordering = ("due_date", "id")
        constraints = [
            models.CheckConstraint(condition=Q(amount__gt=0), name="cheque_amount_positive"),
            models.UniqueConstraint(fields=("direction", "sayad_id"), condition=~Q(sayad_id=""), name="cheque_sayad_unique"),
        ]


class ChequeEvent(models.Model):
    """One status change of a cheque and the journal entry it booked."""

    cheque = models.ForeignKey(Cheque, on_delete=models.CASCADE, related_name="events")
    from_status = models.CharField(max_length=12, blank=True)
    to_status = models.CharField(max_length=12, choices=ChequeStatus.choices)
    date = models.DateField()
    note = models.CharField(max_length=300, blank=True)
    entry = models.ForeignKey("accounting.JournalEntry", on_delete=models.PROTECT, related_name="+")
    created_at = models.DateTimeField(auto_now_add=True)
    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL, related_name="+")

    class Meta:
        ordering = ("id",)
