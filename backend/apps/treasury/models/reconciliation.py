from django.conf import settings
from django.db import models


class LineReconciliation(models.Model):
    """Marks a bank-account journal line as matched against the bank statement."""

    line = models.OneToOneField("accounting.JournalLine", on_delete=models.CASCADE, related_name="reconciliation")
    reconciled_at = models.DateTimeField(auto_now_add=True)
    reconciled_by = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL, related_name="+")
