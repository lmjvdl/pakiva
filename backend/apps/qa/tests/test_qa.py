import pytest

from apps.common.models import ModerationStatus
from apps.qa.codenames import QA_MODERATE
from apps.qa.models import Answer, Question

pytestmark = pytest.mark.django_db
ADMIN = "/api/admin/community/"


def url(product, suffix: str = "") -> str:
    return f"/api/qa/products/{product.slug}/{suffix}"


def ask(api, product, body="آیا این یخچال ابعاد استاندارد دارد؟"):
    return api.post(url(product), {"body": body}, format="json")


def approve(item) -> None:
    item.status = ModerationStatus.APPROVED
    item.save()


def test_question_flow_pending_then_public(user_api, guest_api, product) -> None:
    response = ask(user_api, product)
    assert response.status_code == 201 and response.json()["data"]["status"] == "pending" and response.json()["message"]
    assert guest_api.get(url(product)).json()["data"]["count"] == 0
    approve(Question.objects.get())
    result = guest_api.get(url(product)).json()["data"]["results"][0]
    assert result["author_name"] == "سارا م." and result["answers"] == [] and result["answers_total"] == 0


def test_validation_and_auth(guest_api, user_api, product) -> None:
    assert ask(guest_api, product).status_code in (401, 403)
    assert ask(user_api, product, "کوتاه").status_code == 400
    assert ask(user_api, product, "برای اطلاعات به t.me/shop پیام بدهید").status_code == 400
    assert ask(user_api, product).status_code == 201
    assert ask(user_api, product).status_code == 409


def test_answers_only_on_published_questions(user_api, other_api, product) -> None:
    question = ask(user_api, product).json()["data"]
    assert other_api.post(f"/api/qa/questions/{question['id']}/answers/", {"body": "بله استاندارد است"}, format="json").status_code == 400
    approve(Question.objects.get())
    assert other_api.post(f"/api/qa/questions/{question['id']}/answers/", {"body": "بله استاندارد است"}, format="json").status_code == 201


def test_staff_answer_is_official_published_and_listed_first(user_api, other_api, staff_api, guest_api, product, community_other, make_order) -> None:
    question = ask(user_api, product).json()["data"]
    approve(Question.objects.get())
    make_order(community_other, product)
    other_api.post(f"/api/qa/questions/{question['id']}/answers/", {"body": "من خریدم و استاندارد بود"}, format="json")
    staff = staff_api.post(f"{ADMIN}questions/{question['id']}/answer/", {"body": "ابعاد دقیق در مشخصات آمده است"}, format="json")
    assert staff.status_code == 200
    assert Question.objects.get().status == ModerationStatus.APPROVED  # answering publishes the question
    for answer in Answer.objects.filter(is_staff=False):
        approve(answer)
    answers = guest_api.get(url(product)).json()["data"]["results"][0]["answers"]
    assert [a["is_staff"] for a in answers] == [True, False] and answers[0]["author_name"] == "فروشگاه هوم‌پلاس"
    assert answers[1]["is_buyer"] is True


def test_pending_answers_hidden_from_public(user_api, other_api, guest_api, product) -> None:
    question = ask(user_api, product).json()["data"]
    approve(Question.objects.get())
    other_api.post(f"/api/qa/questions/{question['id']}/answers/", {"body": "پاسخ کاربر عادی"}, format="json")
    assert guest_api.get(url(product)).json()["data"]["results"][0]["answers"] == []


def test_answer_votes(user_api, other_api, product) -> None:
    question = ask(user_api, product).json()["data"]
    approve(Question.objects.get())
    answer = other_api.post(f"/api/qa/questions/{question['id']}/answers/", {"body": "پاسخ کاربر عادی"}, format="json").json()["data"]
    vote = lambda api, helpful=True: api.post(f"/api/qa/answers/{answer['id']}/vote/", {"helpful": helpful}, format="json")
    assert vote(user_api).status_code == 400  # not published
    approve(Answer.objects.get())
    assert vote(other_api).status_code == 400  # own answer
    assert vote(user_api).json()["data"]["helpful_count"] == 1
    assert user_api.get(url(product, "mine/")).json()["data"]["voted_ids"] == [answer["id"]]
    assert vote(user_api, False).json()["data"]["helpful_count"] == 0


def test_mine_lists_pending_questions_and_owner_can_delete(user_api, product) -> None:
    question = ask(user_api, product).json()["data"]
    assert user_api.get(url(product, "mine/")).json()["data"]["questions"][0]["status"] == "pending"
    assert user_api.delete(f"/api/qa/questions/{question['id']}/").status_code == 200
    assert Question.objects.count() == 0


def test_cannot_delete_others_or_staff_answers(user_api, other_api, staff_api, product) -> None:
    question = ask(user_api, product).json()["data"]
    staff_api.post(f"{ADMIN}questions/{question['id']}/answer/", {"body": "پاسخ رسمی فروشگاه"}, format="json")
    assert other_api.delete(f"/api/qa/questions/{question['id']}/").status_code == 404
    assert user_api.delete(f"/api/qa/answers/{Answer.objects.get().id}/").status_code == 404


def test_admin_moderation_and_attention_filter(user_api, staff_api, product) -> None:
    question = ask(user_api, product).json()["data"]
    assert staff_api.get(f"{ADMIN}questions/?needs_attention=true").json()["data"]["count"] == 1
    assert staff_api.post(f"{ADMIN}questions/{question['id']}/moderate/", {"status": "rejected", "reason": "نامرتبط"}, format="json").status_code == 200
    assert staff_api.get(f"{ADMIN}questions/stats/").json()["data"]["rejected"] == 1
    staff_api.post(f"{ADMIN}questions/{question['id']}/answer/", {"body": "پاسخ رسمی فروشگاه"}, format="json")
    detail = staff_api.get(f"{ADMIN}questions/{question['id']}/").json()["data"]
    assert detail["answers_total"] == 1 and detail["answers"][0]["is_staff"] is True


def test_admin_answer_moderation_and_delete(user_api, other_api, staff_api, product) -> None:
    question = ask(user_api, product).json()["data"]
    approve(Question.objects.get())
    answer = other_api.post(f"/api/qa/questions/{question['id']}/answers/", {"body": "پاسخ کاربر عادی"}, format="json").json()["data"]
    assert staff_api.post(f"{ADMIN}answers/{answer['id']}/moderate/", {"status": "approved"}, format="json").json()["data"]["status"] == "approved"
    assert staff_api.delete(f"{ADMIN}answers/{answer['id']}/").status_code in (200, 204)
    assert Answer.objects.count() == 0


def test_admin_needs_permission(user_api, role_api) -> None:
    assert user_api.get(f"{ADMIN}questions/").status_code == 403
    assert role_api(QA_MODERATE).get(f"{ADMIN}questions/").status_code == 200


def test_listing_query_count_does_not_grow_with_data(user_api, guest_api, product, community_customer, django_assert_max_num_queries) -> None:
    from apps.accounts.models import User
    for index in range(6):
        author = User.objects.create(username=f"0915000000{index}", mobile=f"0915000000{index}")
        question = Question.objects.create(product=product, user=author, body=f"پرسش شماره {index} درباره‌ی محصول", status=ModerationStatus.APPROVED)
        for n in range(3):
            Answer.objects.create(question=question, user=community_customer, body=f"پاسخ {n}", status=ModerationStatus.APPROVED)
    with django_assert_max_num_queries(7):
        assert guest_api.get(url(product)).json()["data"]["count"] == 6
