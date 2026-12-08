import pytest

from apps.comments.codenames import COMMENT_MODERATE
from apps.comments.models import ArticleComment
from apps.common.models import ModerationStatus

pytestmark = pytest.mark.django_db
ADMIN = "/api/admin/community/comments/"


def url(article, suffix: str = "") -> str:
    return f"/api/comments/articles/{article.slug}/{suffix}"


def comment(api, article, body="مقاله‌ی بسیار مفیدی بود", **extra):
    return api.post(url(article), {"body": body, **extra}, format="json")


def approve(item) -> None:
    item.status = ModerationStatus.APPROVED
    item.save()


def test_comment_pending_then_visible(user_api, guest_api, article) -> None:
    response = comment(user_api, article)
    assert response.status_code == 201 and response.json()["data"]["status"] == "pending" and response.json()["message"]
    assert guest_api.get(url(article)).json()["data"]["count"] == 0
    approve(ArticleComment.objects.get())
    assert guest_api.get(url(article)).json()["data"]["results"][0]["author_name"] == "سارا م."


def test_only_published_articles_and_login(user_api, guest_api, article) -> None:
    assert comment(guest_api, article).status_code in (401, 403)
    article.status = "draft"
    article.save()
    assert comment(user_api, article).status_code == 404
    assert guest_api.get(url(article)).status_code == 404


def test_validation_and_duplicates(user_api, article) -> None:
    assert comment(user_api, article, "ab").status_code == 400
    assert comment(user_api, article, "سایت ما www.spam.com را ببینید").status_code == 400
    assert comment(user_api, article).status_code == 201
    assert comment(user_api, article).status_code == 409


def test_replies_one_level_and_only_to_approved_top_level(user_api, other_api, guest_api, article) -> None:
    top = comment(user_api, article).json()["data"]
    assert comment(other_api, article, "موافقم", parent=top["id"]).status_code == 400  # parent still pending
    approve(ArticleComment.objects.get())
    reply = comment(other_api, article, "موافقم با شما", parent=top["id"])
    assert reply.status_code == 201
    approve(ArticleComment.objects.get(parent=top["id"]))
    assert comment(user_api, article, "پاسخ به پاسخ", parent=reply.json()["data"]["id"]).status_code == 400
    assert comment(user_api, article, "ریپلای نامعتبر", parent=99999).status_code == 400
    tree = guest_api.get(url(article)).json()["data"]["results"]
    assert len(tree) == 1 and tree[0]["replies"][0]["body"] == "موافقم با شما"


def test_own_pending_comments_and_delete(user_api, other_api, article) -> None:
    created = comment(user_api, article).json()["data"]
    assert user_api.get(url(article, "mine/")).json()["data"][0]["status"] == "pending"
    assert other_api.get(url(article, "mine/")).json()["data"] == []
    assert other_api.delete(f"/api/comments/{created['id']}/").status_code == 404
    assert user_api.delete(f"/api/comments/{created['id']}/").status_code == 200


def test_admin_moderation_and_staff_reply(user_api, staff_api, guest_api, article) -> None:
    created = comment(user_api, article).json()["data"]
    assert staff_api.post(f"{ADMIN}{created['id']}/moderate/", {"status": "approved"}, format="json").status_code == 200
    reply = staff_api.post(f"{ADMIN}{created['id']}/reply/", {"body": "ممنون از همراهی شما"}, format="json")
    assert reply.status_code == 200 and reply.json()["data"]["is_staff"] is True
    thread = guest_api.get(url(article)).json()["data"]["results"][0]
    assert thread["replies"][0]["author_name"] == "تیم هوم‌پلاس"
    assert staff_api.get(ADMIN + "?is_staff=true").json()["data"]["count"] == 1


def test_reject_needs_reason(user_api, staff_api, article) -> None:
    created = comment(user_api, article).json()["data"]
    assert staff_api.post(f"{ADMIN}{created['id']}/moderate/", {"status": "rejected"}, format="json").status_code == 400


def test_admin_needs_permission(user_api, role_api) -> None:
    assert user_api.get(ADMIN).status_code == 403
    assert role_api(COMMENT_MODERATE).get(ADMIN).status_code == 200
