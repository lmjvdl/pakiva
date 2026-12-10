from django.db import transaction
from django.db.models import QuerySet
from django.utils import timezone

from apps.accounts.models import User
from apps.common.exceptions import DomainError
from apps.marketing import messages
from apps.marketing.models import CampaignAudience, CampaignStatus, SmsCampaign
from apps.marketing.services.consent import unsubscribe_url
from apps.orders.models import Order
from apps.sms.services.send import send_message_async

CAMPAIGN_TEMPLATE_KEY = "campaign"


def audience_users(audience: str) -> QuerySet[User]:
    """Customers who agreed to promotional SMS, narrowed by the audience rule."""
    users = User.objects.filter(is_active=True, is_superuser=False, mobile__isnull=False, marketing_consent__is_subscribed=True)
    buyers = Order.objects.exclude(status="cancelled").values("user_id")
    if audience == CampaignAudience.BUYERS:
        users = users.filter(pk__in=buyers)
    elif audience == CampaignAudience.NON_BUYERS:
        users = users.exclude(pk__in=buyers)
    return users


def campaign_text(campaign: SmsCampaign, user: User) -> str:
    return f"{campaign.body}\nلغو دریافت: {unsubscribe_url(user)}"


@transaction.atomic
def start_campaign(campaign: SmsCampaign) -> SmsCampaign:
    """Queue one SMS per consenting customer (each carries that customer's own opt-out link)."""
    campaign = SmsCampaign.objects.select_for_update().get(pk=campaign.pk)
    if campaign.status != CampaignStatus.DRAFT:
        raise DomainError(messages.CAMPAIGN_ALREADY_SENT)
    users = list(audience_users(campaign.audience))
    if not users:
        raise DomainError(messages.CAMPAIGN_NO_AUDIENCE)
    campaign.status, campaign.recipients_count, campaign.sent_at = CampaignStatus.SENT, len(users), timezone.now()
    campaign.save(update_fields=["status", "recipients_count", "sent_at", "updated_at"])
    for user in users:
        text = campaign_text(campaign, user)
        mobile = user.mobile
        transaction.on_commit(lambda mobile=mobile, text=text: send_message_async(mobile, text, template_key=CAMPAIGN_TEMPLATE_KEY))
    return campaign
