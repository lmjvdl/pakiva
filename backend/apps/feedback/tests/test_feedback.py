import pytest

from apps.feedback.codenames import FEEDBACK_MANAGE
from apps.feedback.models import Feedback
from apps.sms.models import SmsTemplate

pytestmark = pytest.mark.django_db
ADMIN = "/api/admin/community/feedback/"


def send(api, **extra):
    payload = {"kind": "suggestion", "topic": "website", "message": "پیشنهاد می‌کنم فیلتر برند در موبایل بهتر شود", **extra}
    return api.post("/api/feedback/", payload, format="json")


def test_guest_can_submit_with_optional_contact(guest_api) -> None:
    response = send(guest_api, name="رضا", mobile="۰۹۱۲۱۲۳۴۵۶۷")
    assert response.status_code == 201 and response.json()["message"] and response.json()["data"]["code"].startswith("FB")
    row = Feedback.objects.get()
    assert row.user is None and row.mobile == "09121234567" and row.status == "new"
    assert send(guest_api).status_code == 201  # contact is optional


def test_signed_in_sender_is_linked_and_mobile_filled(user_api, community_customer) -> None:
    send(user_api, satisfaction=4)
    row = Feedback.objects.get()
    assert row.user == community_customer and row.mobile == community_customer.mobile and row.satisfaction == 4


@pytest.mark.parametrize("extra", [
    {"kind": "rant"}, {"topic": "weather"}, {"message": "کوتاه"}, {"mobile": "123"}, {"email": "bad"},
    {"satisfaction": 7}, {"message": "ببینید www.spam.com چقدر ارزان است لطفا"},
])
def test_validation(guest_api, extra) -> None:
    assert send(guest_api, **extra).status_code == 400
    assert Feedback.objects.count() == 0


def test_honeypot_is_dropped_silently(guest_api) -> None:
    assert send(guest_api, website="http://bot.example").status_code == 201
    assert Feedback.objects.count() == 0


def test_throttle(guest_api) -> None:
    from rest_framework.settings import api_settings
    api_settings.DEFAULT_THROTTLE_RATES["feedback"] = "2/hour"
    try:
        assert [send(guest_api).status_code for _ in range(3)] == [201, 201, 429]
    finally:
        api_settings.DEFAULT_THROTTLE_RATES["feedback"] = "5/hour"


def test_my_feedback_is_private(user_api, other_api, guest_api) -> None:
    send(user_api)
    mine = user_api.get("/api/feedback/mine/").json()["data"]["results"]
    assert len(mine) == 1 and mine[0]["status_label"] == "جدید" and "admin_note" not in mine[0]
    assert other_api.get("/api/feedback/mine/").json()["data"]["count"] == 0
    assert guest_api.get("/api/feedback/mine/").status_code in (401, 403)


def test_admin_triage_note_and_response(user_api, staff_api, community_customer) -> None:
    SmsTemplate.objects.update_or_create(key="feedback_reply", defaults={"title": "t", "body": "پاسخ {code}"})
    send(user_api)
    row = Feedback.objects.get()
    noted = staff_api.patch(f"{ADMIN}{row.id}/manage/", {"admin_note": "به تیم فنی ارجاع شد"}, format="json").json()["data"]
    assert noted["status"] == "reviewing" and noted["admin_note"] == "به تیم فنی ارجاع شد"
    answered = staff_api.patch(f"{ADMIN}{row.id}/manage/", {"response": "ممنون؛ در نسخه‌ی بعد اعمال می‌شود"}, format="json").json()["data"]
    assert answered["status"] == "resolved" and answered["responded_at"]
    mine = user_api.get("/api/feedback/mine/").json()["data"]["results"][0]
    assert mine["response"] == "ممنون؛ در نسخه‌ی بعد اعمال می‌شود" and mine["status"] == "resolved"
    from apps.sms.models import SmsLog
    assert SmsLog.objects.filter(mobile=community_customer.mobile).exists()


def test_admin_list_filters_stats_and_export(guest_api, staff_api) -> None:
    send(guest_api, kind="complaint", topic="shipping", message="ارسال سفارش من خیلی طول کشید متأسفانه")
    send(guest_api, kind="praise", topic="support")
    assert staff_api.get(ADMIN + "?kind=complaint").json()["data"]["count"] == 1
    assert staff_api.get(ADMIN + "?search=ارسال").json()["data"]["count"] == 1
    assert staff_api.get(ADMIN + "stats/").json()["data"]["new"] == 2
    export = staff_api.get(ADMIN + "export/?kind=complaint")
    assert export["Content-Type"].startswith("text/csv") and "ارسال سفارش" in export.content.decode("utf-8-sig")


def test_admin_needs_permission(user_api, role_api) -> None:
    assert user_api.get(ADMIN).status_code == 403
    assert role_api(FEEDBACK_MANAGE).get(ADMIN).status_code == 200
