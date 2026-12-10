from datetime import timedelta

import pytest
from django.utils import timezone
from rest_framework.test import APIClient

from apps.accounts.models import User
from apps.marketing.models import CampaignAudience, CampaignStatus, DiscountCode, DiscountKind, MarketingConsent, SmsCampaign
from apps.marketing.services import campaigns, consent, discount
from apps.sms.models import SmsLog


def _user(mobile: str, subscribed: bool = False) -> User:
    user = User.objects.create(username=mobile, mobile=mobile)
    if subscribed:
        consent.set_consent(user, True)
    return user


def _api(user: User) -> APIClient:
    client = APIClient()
    client.force_authenticate(user)
    return client


@pytest.mark.django_db
def test_consent_toggle_records_timestamps() -> None:
    user = _user("09120000001")
    assert _api(user).get("/api/marketing/consent/").json()["data"] == {"is_subscribed": False}
    assert _api(user).put("/api/marketing/consent/", {"is_subscribed": True}, format="json").status_code == 200
    record = MarketingConsent.objects.get(user=user)
    assert record.is_subscribed and record.subscribed_at
    _api(user).put("/api/marketing/consent/", {"is_subscribed": False}, format="json")
    record.refresh_from_db()
    assert not record.is_subscribed and record.unsubscribed_at


@pytest.mark.django_db
def test_unsubscribe_link_works_without_login_and_rejects_forgery() -> None:
    user = _user("09120000001", subscribed=True)
    token = consent.unsubscribe_token(user)
    assert APIClient().post("/api/marketing/unsubscribe/", {"token": token + "x"}).status_code == 400
    assert APIClient().post("/api/marketing/unsubscribe/", {"token": token}).status_code == 200
    assert not consent.is_subscribed(user)


@pytest.mark.django_db
def test_campaign_reaches_only_consenting_customers_with_their_own_optout_link(django_capture_on_commit_callbacks) -> None:
    yes = _user("09120000001", subscribed=True)
    _user("09120000002")
    _user("09120000003", subscribed=True)
    consent.set_consent(User.objects.get(mobile="09120000003"), False)
    campaign = SmsCampaign.objects.create(title="t", body="تخفیف ویژه با کد OFF10", audience=CampaignAudience.ALL)
    with django_capture_on_commit_callbacks(execute=True):
        campaigns.start_campaign(campaign)
    logs = SmsLog.objects.filter(template_key="campaign")
    assert [log.mobile for log in logs] == ["09120000001"]
    assert consent.unsubscribe_token(yes) in logs[0].text
    campaign.refresh_from_db()
    assert campaign.status == CampaignStatus.SENT and campaign.recipients_count == 1


@pytest.mark.django_db
def test_campaign_cannot_be_sent_twice_or_to_nobody() -> None:
    campaign = SmsCampaign.objects.create(title="t", body="x")
    with pytest.raises(Exception, match="رضایت"):
        campaigns.start_campaign(campaign)
    _user("09120000001", subscribed=True)
    campaigns.start_campaign(campaign)
    with pytest.raises(Exception, match="قبلاً"):
        campaigns.start_campaign(campaign)


@pytest.mark.django_db
def test_percent_code_cap_minimum_and_per_user_limit() -> None:
    user = _user("09120000001")
    code = DiscountCode.objects.create(code="OFF10", kind=DiscountKind.PERCENT, value=10, max_discount=500_000, min_order_amount=1_000_000)
    assert discount.validate_code(" off10 ", user, 2_000_000)[1] == 200_000
    assert discount.validate_code("OFF10", user, 9_000_000)[1] == 500_000
    with pytest.raises(Exception, match="حداقل"):
        discount.validate_code("OFF10", user, 500_000)
    discount.redeem(code, user, "HP1", 200_000)
    with pytest.raises(Exception, match="قبلاً"):
        discount.validate_code("OFF10", user, 2_000_000)
    assert DiscountCode.objects.get().used_count == 1


@pytest.mark.django_db
def test_code_expiry_usage_limit_and_fixed_cap() -> None:
    user = _user("09120000001")
    DiscountCode.objects.create(code="OLD", kind=DiscountKind.FIXED, value=100_000, expires_at=timezone.now() - timedelta(days=1))
    with pytest.raises(Exception, match="مهلت"):
        discount.validate_code("OLD", user, 1_000_000)
    DiscountCode.objects.create(code="FULL", kind=DiscountKind.FIXED, value=100_000, usage_limit=1, used_count=1)
    with pytest.raises(Exception, match="ظرفیت"):
        discount.validate_code("FULL", user, 1_000_000)
    DiscountCode.objects.create(code="BIG", kind=DiscountKind.FIXED, value=5_000_000)
    assert discount.validate_code("BIG", user, 1_000_000)[1] == 1_000_000
    with pytest.raises(Exception, match="نامعتبر"):
        discount.validate_code("NOPE", user, 1)


@pytest.mark.django_db
def test_admin_endpoints_need_the_permission() -> None:
    assert _api(_user("09120000001")).get("/api/admin/marketing/discount-codes/").status_code == 403
    root = APIClient()
    root.force_authenticate(User.objects.create_superuser(username="root", password="pw-123456"))
    created = root.post("/api/admin/marketing/discount-codes/", {"code": "x1", "kind": "percent", "value": 120}, format="json")
    assert created.status_code == 400
    ok = root.post("/api/admin/marketing/discount-codes/", {"code": "x1", "kind": "percent", "value": 20}, format="json")
    assert ok.status_code == 201 and ok.json()["data"]["code"] == "X1"
