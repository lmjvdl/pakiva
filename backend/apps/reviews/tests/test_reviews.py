import pytest
from rest_framework.settings import api_settings

from apps.orders.models import OrderStatus
from apps.common.models import ModerationStatus
from apps.reviews.codenames import REVIEW_MODERATE
from apps.reviews.models import Review

pytestmark = pytest.mark.django_db


def url(product, suffix: str = "") -> str:
    return f"/api/reviews/products/{product.slug}/{suffix}"


def post(api, product, **extra):
    payload = {"rating": 4, "title": "خوب بود", "body": "کیفیت ساخت عالی و مصرف برق کم", "pros": ["ساکت"], "cons": [], **extra}
    return api.post(url(product), payload, format="json")


def approve(review: Review) -> None:
    review.status = ModerationStatus.APPROVED
    review.save()


def test_new_review_is_pending_and_hidden_until_approved(user_api, guest_api, product) -> None:
    response = post(user_api, product)
    assert response.status_code == 201 and response.json()["data"]["status"] == "pending" and response.json()["message"]
    assert guest_api.get(url(product)).json()["data"]["count"] == 0
    approve(Review.objects.get())
    listing = guest_api.get(url(product)).json()["data"]
    assert listing["count"] == 1 and listing["results"][0]["author_name"] == "سارا م."


def test_auto_approve_setting_publishes_immediately(user_api, guest_api, product, settings) -> None:
    settings.COMMUNITY_AUTO_APPROVE = True
    assert post(user_api, product).json()["data"]["status"] == "approved"
    assert guest_api.get(url(product)).json()["data"]["count"] == 1


def test_requires_login_and_one_review_per_product(guest_api, user_api, product) -> None:
    assert post(guest_api, product).status_code in (401, 403)
    assert post(user_api, product).status_code == 201
    assert post(user_api, product).status_code == 409


def test_validation_rules(user_api, product) -> None:
    assert post(user_api, product, rating=0).status_code == 400
    assert post(user_api, product, rating=6).status_code == 400
    assert post(user_api, product, body="کوتاه").status_code == 400
    assert post(user_api, product, body="برای خرید به سایت example.com بروید").status_code == 400
    assert post(user_api, product, pros=["الف"] * 6).status_code == 400
    assert post(user_api, product, body="", title="").status_code == 201


def test_unknown_or_inactive_product_404(user_api, product) -> None:
    product.is_active = False
    product.save()
    assert post(user_api, product).status_code == 404


def test_verified_purchase_flag(user_api, community_customer, product, make_order) -> None:
    assert user_api.get(url(product, "mine/")).json()["data"]["has_purchased"] is False
    make_order(community_customer, product)
    review = post(user_api, product).json()["data"]
    assert review["is_verified_purchase"] is True
    assert user_api.get(url(product, "mine/")).json()["data"]["has_purchased"] is True


def test_cancelled_order_is_not_a_purchase(user_api, community_customer, product, make_order) -> None:
    make_order(community_customer, product, OrderStatus.CANCELLED)
    assert post(user_api, product).json()["data"]["is_verified_purchase"] is False


def test_summary_counts_only_approved(user_api, other_api, guest_api, product, community_customer, community_other) -> None:
    post(user_api, product, rating=5, recommend=True)
    post(other_api, product, rating=2, recommend=False)
    assert guest_api.get(url(product, "summary/")).json()["data"]["count"] == 0
    for review in Review.objects.all():
        approve(review)
    summary = guest_api.get(url(product, "summary/")).json()["data"]
    assert summary["count"] == 2 and summary["average"] == 3.5
    assert summary["distribution"] == {"5": 1, "4": 0, "3": 0, "2": 1, "1": 0}
    assert summary["recommend_percent"] == 50


def test_sort_and_star_filter(user_api, other_api, guest_api, product) -> None:
    post(user_api, product, rating=5)
    post(other_api, product, rating=1)
    for review in Review.objects.all():
        approve(review)
    assert [r["rating"] for r in guest_api.get(url(product) + "?sort=lowest").json()["data"]["results"]] == [1, 5]
    assert [r["rating"] for r in guest_api.get(url(product) + "?sort=highest").json()["data"]["results"]] == [5, 1]
    assert guest_api.get(url(product) + "?rating=5").json()["data"]["count"] == 1


def test_edit_resets_moderation_and_delete(user_api, product) -> None:
    review = post(user_api, product).json()["data"]
    approve(Review.objects.get())
    edited = user_api.patch(f"/api/reviews/{review['id']}/", {"rating": 3, "body": "پس از دو ماه نظرم کمی تغییر کرد"}, format="json")
    assert edited.status_code == 200 and edited.json()["data"]["status"] == "pending" and edited.json()["data"]["rating"] == 3
    assert user_api.delete(f"/api/reviews/{review['id']}/").status_code == 200
    assert Review.objects.count() == 0


def test_cannot_touch_someone_elses_review(user_api, other_api, product) -> None:
    review = post(user_api, product).json()["data"]
    assert other_api.patch(f"/api/reviews/{review['id']}/", {"rating": 1}, format="json").status_code == 404
    assert other_api.delete(f"/api/reviews/{review['id']}/").status_code == 404


def test_mine_endpoint_shows_pending_review_and_votes(user_api, other_api, product) -> None:
    post(user_api, product)
    mine = user_api.get(url(product, "mine/")).json()["data"]
    assert mine["review"]["status"] == "pending" and mine["voted_ids"] == []
    assert other_api.get(url(product, "mine/")).json()["data"]["review"] is None


def test_helpful_votes(user_api, other_api, product) -> None:
    review = post(user_api, product).json()["data"]
    vote = lambda api, helpful=True: api.post(f"/api/reviews/{review['id']}/vote/", {"helpful": helpful}, format="json")
    assert vote(other_api).status_code == 400  # not published yet
    approve(Review.objects.get())
    assert vote(user_api).status_code == 400  # own review
    assert vote(other_api).json()["data"]["helpful_count"] == 1
    assert vote(other_api).json()["data"]["helpful_count"] == 1  # idempotent
    assert other_api.get(url(product, "mine/")).json()["data"]["voted_ids"] == [review["id"]]
    assert vote(other_api, False).json()["data"]["helpful_count"] == 0


def test_rejected_review_is_hidden_and_shows_reason_to_author(user_api, staff_api, product) -> None:
    review = post(user_api, product).json()["data"]
    assert staff_api.post(f"/api/admin/community/reviews/{review['id']}/moderate/", {"status": "rejected"}, format="json").status_code == 400
    ok = staff_api.post(f"/api/admin/community/reviews/{review['id']}/moderate/", {"status": "rejected", "reason": "نامرتبط"}, format="json")
    assert ok.status_code == 200 and ok.json()["data"]["status"] == "rejected"
    mine = user_api.get(url(product, "mine/")).json()["data"]["review"]
    assert mine["status"] == "rejected" and mine["rejection_reason"] == "نامرتبط"


def test_admin_approve_reply_and_filters(user_api, staff_api, guest_api, product) -> None:
    review = post(user_api, product).json()["data"]
    base = "/api/admin/community/reviews/"
    assert staff_api.get(base + "?status=pending").json()["data"]["count"] == 1
    assert staff_api.post(f"{base}{review['id']}/moderate/", {"status": "approved"}, format="json").json()["data"]["status"] == "approved"
    reply = staff_api.post(f"{base}{review['id']}/reply/", {"reply": "ممنون از نظر شما"}, format="json")
    assert reply.json()["data"]["admin_reply"] == "ممنون از نظر شما"
    assert guest_api.get(url(product)).json()["data"]["results"][0]["admin_reply"] == "ممنون از نظر شما"
    assert staff_api.get(base + "stats/").json()["data"] == {"pending": 0, "approved": 1, "rejected": 0}
    assert staff_api.get(base + "?search=" + product.title).json()["data"]["count"] == 1


def test_admin_endpoints_need_permission(user_api, role_api, product) -> None:
    assert user_api.get("/api/admin/community/reviews/").status_code == 403
    assert role_api(REVIEW_MODERATE).get("/api/admin/community/reviews/").status_code == 200
    assert role_api().get("/api/admin/community/reviews/").status_code == 403


def test_public_payload_has_no_private_fields(user_api, guest_api, product) -> None:
    post(user_api, product)
    approve(Review.objects.get())
    row = guest_api.get(url(product)).json()["data"]["results"][0]
    assert not {"user", "status", "rejection_reason", "mobile"} & set(row)


def test_write_throttle(user_api, product) -> None:
    api_settings.DEFAULT_THROTTLE_RATES["community"] = "2/hour"
    try:
        for _ in range(2):
            post(user_api, product, rating=0)
        assert post(user_api, product).status_code == 429
    finally:
        api_settings.DEFAULT_THROTTLE_RATES["community"] = "20/hour"


def test_listing_query_count_does_not_grow_with_data(guest_api, product, django_assert_max_num_queries) -> None:
    from apps.accounts.models import User
    for index in range(8):
        author = User.objects.create(username=f"0916000000{index}", mobile=f"0916000000{index}")
        Review.objects.create(product=product, user=author, rating=4, body="نظر آزمایشی", status=ModerationStatus.APPROVED)
    with django_assert_max_num_queries(5):
        assert guest_api.get(url(product)).json()["data"]["count"] == 8
