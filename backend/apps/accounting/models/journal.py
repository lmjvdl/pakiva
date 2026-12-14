from typing import NoReturn

from django.conf import settings
from django.db import models
from django.db.models import Q

from apps.accounting import messages
from apps.accounting.models.account import Account
from apps.common.exceptions import DomainError
from apps.common.models import TimeStampedModel


class FiscalYear(TimeStampedModel):
    """A Jalali fiscal year. `last_number` is the journal number counter, always changed under a row lock."""

    year = models.PositiveSmallIntegerField(unique=True)
    start_date = models.DateField()
    end_date = models.DateField()
    locked_until = models.DateField(null=True, blank=True, help_text="No entry may be dated on or before this day.")
    is_closed = models.BooleanField(default=False)
    last_number = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ("-year",)

    def __str__(self) -> str:
        return str(self.year)


class JournalEntry(TimeStampedModel):
    """A posted, immutable double-entry document. Mistakes are fixed with a reversal entry."""

    fiscal_year = models.ForeignKey(FiscalYear, on_delete=models.PROTECT, related_name="entries")
    number = models.PositiveIntegerField()
    date = models.DateField(db_index=True)
    description = models.CharField(max_length=300)
    total = models.BigIntegerField(help_text="Sum of debits (equal to the sum of credits), in Toman.")
    source_type = models.CharField(max_length=40, blank=True)
    source_id = models.CharField(max_length=40, blank=True)
    action = models.CharField(max_length=40, blank=True)
    reversal_of = models.OneToOneField("self", null=True, blank=True, on_delete=models.PROTECT, related_name="reversed_by")
    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL, related_name="+")

    class Meta:
        ordering = ("-date", "-number")
        constraints = [
            models.UniqueConstraint(fields=("fiscal_year", "number"), name="journal_number_unique_per_year"),
            models.UniqueConstraint(
                fields=("source_type", "source_id", "action"), condition=~Q(source_type=""), name="journal_source_unique",
            ),
        ]

    def save(self, *args, **kwargs) -> None:
        if self.pk and not kwargs.get("force_insert"):
            raise DomainError(messages.ENTRY_IMMUTABLE)
        super().save(*args, **kwargs)

    def delete(self, *args, **kwargs) -> NoReturn:
        raise DomainError(messages.ENTRY_IMMUTABLE)


class JournalLine(models.Model):
    """One debit or credit leg of an entry."""

    entry = models.ForeignKey(JournalEntry, on_delete=models.PROTECT, related_name="lines")
    account = models.ForeignKey(Account, on_delete=models.PROTECT, related_name="lines")
    debit = models.BigIntegerField(default=0)
    credit = models.BigIntegerField(default=0)
    description = models.CharField(max_length=300, blank=True)
    party = models.ForeignKey("accounting.Party", null=True, blank=True, on_delete=models.PROTECT, related_name="lines")

    class Meta:
        ordering = ("id",)
        constraints = [
            models.CheckConstraint(
                condition=(Q(debit__gt=0, credit=0) | Q(credit__gt=0, debit=0)), name="journal_line_one_side_positive",
            ),
        ]

    def save(self, *args, **kwargs) -> None:
        if self.pk and not kwargs.get("force_insert"):
            raise DomainError(messages.ENTRY_IMMUTABLE)
        super().save(*args, **kwargs)

    def delete(self, *args, **kwargs) -> NoReturn:
        raise DomainError(messages.ENTRY_IMMUTABLE)
