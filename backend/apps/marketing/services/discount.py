from django.db import transaction
from django.db.models import F
from django.utils import timezone

from apps.accounts.models import User
from apps.common.exceptions import DomainError
from apps.marketing import messages
from apps.marketing.models import DiscountCode, DiscountKind, DiscountRedemption


def normalize(code: str) -> str:
    return code.strip().upper()


def discount_amount(code: DiscountCode, items_total: int) -> int:
    """Toman taken off `items_total`; never more than the total itself."""
    if code.kind == DiscountKind.PERCENT:
        amount = items_total * code.value // 100
        if code.max_discount:
            amount = min(amount, code.max_discount)
    else:
        amount = code.value
    return min(amount, items_total)


def validate_code(raw_code: str, user: User, items_total: int) -> tuple[DiscountCode, int]:
    """Return the code and its discount for this customer and cart, or raise a user-facing error."""
    code = DiscountCode.objects.filter(code=normalize(raw_code), is_active=True).first()
    if code is None:
        raise DomainError(messages.CODE_INVALID)
    now = timezone.now()
    if code.starts_at and code.starts_at > now:
        raise DomainError(messages.CODE_NOT_STARTED)
    if code.expires_at and code.expires_at <= now:
        raise DomainError(messages.CODE_EXPIRED)
    if code.usage_limit and code.used_count >= code.usage_limit:
        raise DomainError(messages.CODE_USED_UP)
    if code.per_user_limit and DiscountRedemption.objects.filter(code=code, user=user).count() >= code.per_user_limit:
        raise DomainError(messages.CODE_ALREADY_USED)
    if items_total < code.min_order_amount:
        raise DomainError(messages.CODE_MIN_ORDER.format(amount=f"{code.min_order_amount:,}"))
    return code, discount_amount(code, items_total)


@transaction.atomic
def release(order_number: str) -> None:
    """Give a cancelled order's code use back, so the customer and the usage limit are not charged for it."""
    for redemption in DiscountRedemption.objects.select_for_update().filter(order_number=order_number):
        DiscountCode.objects.filter(pk=redemption.code_id, used_count__gt=0).update(used_count=F("used_count") - 1)
        redemption.delete()


@transaction.atomic
def redeem(code: DiscountCode, user: User, order_number: str, amount: int) -> DiscountRedemption:
    """Count a use; the counter is bumped atomically so the usage limit cannot be exceeded by parallel orders."""
    locked = DiscountCode.objects.select_for_update().get(pk=code.pk)
    if locked.usage_limit and locked.used_count >= locked.usage_limit:
        raise DomainError(messages.CODE_USED_UP)
    DiscountCode.objects.filter(pk=code.pk).update(used_count=F("used_count") + 1)
    return DiscountRedemption.objects.create(code=code, user=user, order_number=order_number, amount=amount)
