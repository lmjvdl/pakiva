from django.dispatch import receiver

from apps.installments.services.collect import apply_cleared_cheque
from apps.treasury.signals import cheque_cleared


@receiver(cheque_cleared)
def pay_installments_of_cleared_cheque(sender: object, cheque_id: int, entry_date, **kwargs: object) -> None:
    apply_cleared_cheque(cheque_id, entry_date)
