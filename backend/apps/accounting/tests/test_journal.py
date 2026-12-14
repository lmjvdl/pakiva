import threading
from datetime import date

import pytest
from django.db import connection

from apps.accounting.models import Account, JournalEntry, JournalLine
from apps.accounting.selectors.balances import trial_balance
from apps.accounting.services.fiscal_year import create_fiscal_year, set_lock_date, year_bounds
from apps.accounting.services.journal import LineInput, SourceRef, post_entry, reverse_entry
from apps.common.exceptions import DomainError
from apps.accounting.tests.conftest import ENTRY_DATE


def sale(cash, sales, amount=1000, **extra):
    return post_entry(
        entry_date=ENTRY_DATE, description="sale", lines=[LineInput(cash, debit=amount), LineInput(sales, credit=amount)], **extra,
    )


def test_year_bounds_cover_jalali_year():
    start, end = year_bounds(1405)
    assert start == date(2026, 3, 21)
    assert end == date(2027, 3, 20)


def test_default_chart_is_consistent(db):
    assert Account.objects.filter(is_postable=True, children__isnull=False).count() == 0
    assert Account.objects.get(code="4102").nature == "debit"


def test_post_balanced_entry_numbers_sequentially(year, cash, sales):
    first, second = sale(cash, sales), sale(cash, sales, 500)
    assert (first.number, second.number) == (1, 2)
    assert first.total == 1000


@pytest.mark.parametrize("debit,credit", [(1000, 900), (0, 0), (-5, 0)])
def test_unbalanced_or_invalid_rejected(year, cash, sales, debit, credit):
    with pytest.raises(DomainError):
        post_entry(entry_date=ENTRY_DATE, description="x", lines=[LineInput(cash, debit=debit), LineInput(sales, credit=credit)])
    assert JournalEntry.objects.count() == 0


def test_line_cannot_have_both_sides(year, cash, sales):
    with pytest.raises(DomainError):
        post_entry(entry_date=ENTRY_DATE, description="x", lines=[LineInput(cash, debit=5, credit=5), LineInput(sales, credit=0, debit=0)])


def test_group_account_not_postable(year, cash):
    group = Account.objects.get(code="11")
    with pytest.raises(DomainError):
        post_entry(entry_date=ENTRY_DATE, description="x", lines=[LineInput(group, debit=5), LineInput(cash, credit=5)])


def test_inactive_account_rejected(year, cash, sales):
    sales.is_active = False
    sales.save()
    with pytest.raises(DomainError):
        sale(cash, sales)


def test_no_fiscal_year_and_closed_year(db, year, cash, sales):
    with pytest.raises(DomainError):
        post_entry(entry_date=date(2030, 1, 1), description="x", lines=[LineInput(cash, debit=5), LineInput(sales, credit=5)])
    year.is_closed = True
    year.save()
    with pytest.raises(DomainError):
        sale(cash, sales)


def test_lock_date_blocks_entries_on_or_before(year, cash, sales):
    set_lock_date(year, ENTRY_DATE)
    with pytest.raises(DomainError):
        sale(cash, sales)
    set_lock_date(year, None)
    sale(cash, sales)


def test_lock_date_must_be_inside_year(year):
    with pytest.raises(DomainError):
        set_lock_date(year, date(2020, 1, 1))


def test_duplicate_year_rejected(year):
    with pytest.raises(DomainError):
        create_fiscal_year(1405)


def test_source_makes_posting_idempotent(year, cash, sales):
    source = SourceRef("order", "7", "paid")
    assert sale(cash, sales, source=source).pk == sale(cash, sales, source=source).pk
    assert JournalEntry.objects.count() == 1
    assert sale(cash, sales, source=SourceRef("order", "7", "refund")).pk != sale(cash, sales, source=source).pk


def test_posted_entries_are_immutable(year, cash, sales):
    entry = sale(cash, sales)
    entry.description = "changed"
    with pytest.raises(DomainError):
        entry.save()
    with pytest.raises(DomainError):
        entry.delete()
    line = entry.lines.first()
    line.debit = 1
    with pytest.raises(DomainError):
        line.save()
    with pytest.raises(DomainError):
        line.delete()


def test_reverse_mirrors_and_blocks_second_reverse(year, cash, sales):
    entry = sale(cash, sales)
    reversal = reverse_entry(entry, entry_date=ENTRY_DATE, reason="oops")
    assert reversal.reversal_of == entry
    assert {(l.account.code, l.debit, l.credit) for l in reversal.lines.all()} == {("1101", 0, 1000), ("4101", 1000, 0)}
    with pytest.raises(DomainError):
        reverse_entry(entry, entry_date=ENTRY_DATE, reason="again")
    with pytest.raises(DomainError):
        reverse_entry(reversal, entry_date=ENTRY_DATE, reason="again")
    assert all(row.balance == 0 for row in trial_balance(fiscal_year_id=year.pk))


def test_trial_balance_totals_and_natural_sign(year, cash, sales):
    sale(cash, sales, 1000)
    sale(cash, sales, 250)
    rows = {row.account.code: row for row in trial_balance(fiscal_year_id=year.pk)}
    assert rows["1101"].debit == 1250 and rows["1101"].balance == 1250
    assert rows["4101"].credit == 1250 and rows["4101"].balance == 1250
    assert sum(r.debit for r in rows.values()) == sum(r.credit for r in rows.values())


def test_trial_balance_up_to_date(year, cash, sales):
    sale(cash, sales, 1000)
    post_entry(entry_date=date(2026, 8, 1), description="later", lines=[LineInput(cash, debit=7), LineInput(sales, credit=7)])
    rows = trial_balance(fiscal_year_id=year.pk, up_to=date(2026, 6, 1))
    assert sum(r.debit for r in rows) == 1000


@pytest.mark.django_db(transaction=True)
@pytest.mark.skipif(connection.vendor == "sqlite", reason="needs row locks of a real database")
def test_concurrent_posting_keeps_numbers_unique(year, cash, sales):
    def worker():
        sale(cash, sales)
        connection.close()

    threads = [threading.Thread(target=worker) for _ in range(6)]
    [t.start() for t in threads]
    [t.join() for t in threads]
    assert sorted(JournalEntry.objects.values_list("number", flat=True)) == [1, 2, 3, 4, 5, 6]


def test_db_check_constraint_rejects_two_sided_line(year, cash, sales):
    from django.db import IntegrityError, transaction

    entry = sale(cash, sales)
    with pytest.raises(IntegrityError), transaction.atomic():
        JournalLine.objects.bulk_create([JournalLine(entry=entry, account=cash, debit=1, credit=1)])
