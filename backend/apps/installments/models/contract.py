from decimal import Decimal

from django.conf import settings
from django.db import models
from django.db.models import Q

from apps.common.models import TimeStampedModel
from apps.installments.models.plan import ProfitMethod


class ContractStatus(models.TextChoices):
    ACTIVE = "active", "فعال"
    SETTLED = "settled", "تسویه‌شده"


class InstallmentStatus(models.TextChoices):
    PENDING = "pending", "در انتظار"
    PARTIAL = "partial", "پرداخت ناقص"
    PAID = "paid", "پرداخت‌شده"


class InstallmentContract(TimeStampedModel):
    """A sale on installments. Plan terms are copied so editing the plan never changes a signed contract."""

    number = models.CharField(max_length=20, unique=True)
    party = models.ForeignKey("accounting.Party", on_delete=models.PROTECT, related_name="contracts")
    plan = models.ForeignKey("installments.InstallmentPlan", on_delete=models.PROTECT, related_name="contracts")
    status = models.CharField(max_length=10, choices=ContractStatus.choices, default=ContractStatus.ACTIVE, db_index=True)
    contract_date = models.DateField()
    first_due_date = models.DateField()
    months = models.PositiveSmallIntegerField()
    method = models.CharField(max_length=10, choices=ProfitMethod.choices)
    monthly_percent = models.DecimalField(max_digits=5, decimal_places=2)
    rounding_unit = models.PositiveIntegerField()
    grace_days = models.PositiveSmallIntegerField(default=0)
    late_monthly_percent = models.DecimalField(max_digits=5, decimal_places=2, default=Decimal("0"))
    late_cap_percent = models.DecimalField(max_digits=5, decimal_places=2, default=Decimal("0"))
    early_discount_percent = models.DecimalField(max_digits=5, decimal_places=2, default=Decimal("0"))
    cash_price = models.BigIntegerField()
    down_payment = models.BigIntegerField()
    principal = models.BigIntegerField()
    profit_total = models.BigIntegerField()
    total_payable = models.BigIntegerField(help_text="Principal plus profit (what the installments add up to).")
    late_fees_charged = models.BigIntegerField(default=0)
    sale_entry = models.OneToOneField("accounting.JournalEntry", on_delete=models.PROTECT, related_name="+")
    note = models.CharField(max_length=300, blank=True)
    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL, related_name="+")

    class Meta:
        ordering = ("-contract_date", "-id")
        constraints = [
            models.CheckConstraint(condition=Q(principal__gt=0, cash_price__gt=0, down_payment__gte=0), name="contract_amounts_valid"),
        ]


class ContractItem(models.Model):
    """A sold line of the contract, backed by an in-store sale (stock, price and cost snapshot)."""

    contract = models.ForeignKey(InstallmentContract, on_delete=models.CASCADE, related_name="items")
    sale = models.OneToOneField("inventory.InStoreSale", on_delete=models.PROTECT, related_name="contract_item")


class Guarantor(models.Model):
    contract = models.ForeignKey(InstallmentContract, on_delete=models.CASCADE, related_name="guarantors")
    name = models.CharField(max_length=150)
    mobile = models.CharField(max_length=20, blank=True)
    national_id = models.CharField(max_length=12, blank=True)
    address = models.CharField(max_length=300, blank=True)
    note = models.CharField(max_length=300, blank=True)


class Installment(models.Model):
    contract = models.ForeignKey(InstallmentContract, on_delete=models.CASCADE, related_name="installments")
    number = models.PositiveSmallIntegerField()
    due_date = models.DateField(db_index=True)
    amount = models.BigIntegerField()
    principal_part = models.BigIntegerField()
    profit_part = models.BigIntegerField()
    paid_amount = models.BigIntegerField(default=0)
    profit_recognized = models.BigIntegerField(default=0)
    status = models.CharField(max_length=10, choices=InstallmentStatus.choices, default=InstallmentStatus.PENDING, db_index=True)
    paid_at = models.DateField(null=True, blank=True)
    cheque = models.ForeignKey("treasury.Cheque", null=True, blank=True, on_delete=models.SET_NULL, related_name="installments")

    class Meta:
        ordering = ("contract_id", "number")
        constraints = [
            models.UniqueConstraint(fields=("contract", "number"), name="installment_number_unique"),
            models.CheckConstraint(condition=Q(paid_amount__gte=0, paid_amount__lte=models.F("amount")), name="installment_paid_within_amount"),
        ]

    @property
    def remaining(self) -> int:
        return self.amount - self.paid_amount


class InstallmentPayment(models.Model):
    """One slice of money applied to an installment (immutable record)."""

    installment = models.ForeignKey(Installment, on_delete=models.CASCADE, related_name="payments")
    amount = models.BigIntegerField()
    date = models.DateField()
    kind = models.CharField(max_length=20)
    voucher = models.ForeignKey("treasury.Voucher", null=True, blank=True, on_delete=models.SET_NULL, related_name="+")
    cheque = models.ForeignKey("treasury.Cheque", null=True, blank=True, on_delete=models.SET_NULL, related_name="+")
    profit_recognized = models.BigIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("id",)
