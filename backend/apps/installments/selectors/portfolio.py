from datetime import date

from django.db.models import F, Sum

from apps.installments.models import ContractStatus, Installment, InstallmentStatus

BUCKETS = (("current", None, 0), ("1_30", 1, 30), ("31_60", 31, 60), ("61_90", 61, 90), ("over_90", 91, None))


def portfolio(as_of: date) -> dict[str, object]:
    """Outstanding installment money of active contracts, split by how many days it is overdue."""
    open_items = Installment.objects.filter(contract__status=ContractStatus.ACTIVE).exclude(status=InstallmentStatus.PAID)
    buckets = []
    for key, low, high in BUCKETS:
        items = open_items
        if low is None:
            items = items.filter(due_date__gte=as_of)
        else:
            items = items.filter(due_date__lte=date.fromordinal(as_of.toordinal() - low))
            if high is not None:
                items = items.filter(due_date__gt=date.fromordinal(as_of.toordinal() - high - 1))
        total = items.aggregate(total=Sum(F("amount") - F("paid_amount")))["total"] or 0
        buckets.append({"bucket": key, "count": items.count(), "amount": total})
    overdue = sum(b["amount"] for b in buckets if b["bucket"] != "current")
    return {"as_of": as_of, "buckets": buckets, "outstanding": sum(b["amount"] for b in buckets), "overdue": overdue, "active_contracts": open_items.values("contract").distinct().count()}
