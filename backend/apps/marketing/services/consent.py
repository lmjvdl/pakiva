from django.conf import settings
from django.core import signing
from django.db import transaction
from django.utils import timezone

from apps.accounts.models import User
from apps.marketing.models import MarketingConsent

UNSUBSCRIBE_SALT = "marketing-unsubscribe"


def is_subscribed(user: User) -> bool:
    return MarketingConsent.objects.filter(user=user, is_subscribed=True).exists()


@transaction.atomic
def set_consent(user: User, subscribed: bool) -> MarketingConsent:
    """Record the customer's choice with its timestamp."""
    consent, _ = MarketingConsent.objects.get_or_create(user=user)
    if consent.is_subscribed != subscribed:
        consent.is_subscribed = subscribed
        now = timezone.now()
        if subscribed:
            consent.subscribed_at = now
        else:
            consent.unsubscribed_at = now
        consent.save()
    return consent


def unsubscribe_token(user: User) -> str:
    return signing.dumps(user.pk, salt=UNSUBSCRIBE_SALT)


def unsubscribe_url(user: User) -> str:
    return f"{settings.FRONTEND_URL.rstrip('/')}/unsubscribe/{unsubscribe_token(user)}"


def unsubscribe_with_token(token: str) -> bool:
    """One-tap opt-out from the SMS link; False when the token is not ours."""
    try:
        user_id = signing.loads(token, salt=UNSUBSCRIBE_SALT)
    except signing.BadSignature:
        return False
    user = User.objects.filter(pk=user_id).first()
    if user is None:
        return False
    set_consent(user, False)
    return True
