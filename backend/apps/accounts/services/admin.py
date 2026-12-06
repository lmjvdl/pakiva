from apps.accounts.models import User
from apps.common.exceptions import DomainError

MAX_RECENT_ORDERS = 10
CANNOT_DEACTIVATE_SELF = "نمی‌توانید حساب خودتان را غیرفعال کنید."
CANNOT_DEACTIVATE_SUPERUSER = "حساب مدیر کل را نمی‌توان غیرفعال کرد."


def ensure_can_change_active(actor: User, target: User, is_active: bool) -> None:
    """Block deactivating yourself or a superuser, which could lock everyone out of the panel."""
    if is_active:
        return
    if actor.pk == target.pk:
        raise DomainError(CANNOT_DEACTIVATE_SELF)
    if target.is_superuser:
        raise DomainError(CANNOT_DEACTIVATE_SUPERUSER)
