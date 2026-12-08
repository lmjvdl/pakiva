from datetime import timedelta

import pytest
from django.utils import timezone

from apps.surveys.codenames import SURVEY_MANAGE
from apps.surveys.models import Survey, SurveyAnswer

pytestmark = pytest.mark.django_db
ADMIN = "/api/admin/community/surveys/"


def payload(**extra):
    return {
        "title": "رضایت از خرید", "slug": "satisfaction", "is_active": True, "description": "نظر شما برای ما مهم است",
        "questions": [
            {"text": "کدام دسته را بیشتر می‌خرید؟", "kind": "single", "is_required": True,
             "options": [{"text": "یخچال"}, {"text": "ماشین لباسشویی"}, {"text": "جاروبرقی"}]},
            {"text": "چه ویژگی‌هایی برایتان مهم است؟", "kind": "multiple", "is_required": False,
             "options": [{"text": "قیمت"}, {"text": "گارانتی"}, {"text": "مصرف انرژی"}]},
            {"text": "امتیاز شما به فروشگاه", "kind": "rating", "is_required": True},
            {"text": "پیشنهاد شما", "kind": "text", "is_required": False},
        ],
        **extra,
    }


@pytest.fixture
def survey(staff_api) -> dict:
    response = staff_api.post(ADMIN, payload(), format="json")
    assert response.status_code == 201, response.json()
    return response.json()["data"]


def answers(survey: dict, *, single=0, multi=(1,), rating=5, text="عالی") -> dict:
    q = survey["questions"]
    return {"answers": [
        {"question": q[0]["id"], "options": [q[0]["options"][single]["id"]]},
        {"question": q[1]["id"], "options": [q[1]["options"][i]["id"] for i in multi]},
        {"question": q[2]["id"], "rating": rating},
        {"question": q[3]["id"], "text": text},
    ]}


def submit(api, survey, body=None):
    return api.post(f"/api/surveys/{survey['slug']}/submit/", body or answers(survey), format="json")


def test_builder_creates_nested_structure(survey) -> None:
    assert [q["kind"] for q in survey["questions"]] == ["single", "multiple", "rating", "text"]
    assert len(survey["questions"][0]["options"]) == 3 and survey["state"] == "open"


def test_builder_validation(staff_api) -> None:
    assert staff_api.post(ADMIN, payload(questions=[]), format="json").status_code == 400
    bad = payload()
    bad["questions"][0]["options"] = [{"text": "فقط یکی"}]
    assert staff_api.post(ADMIN, bad, format="json").status_code == 400
    soon = timezone.now()
    assert staff_api.post(ADMIN, payload(starts_at=soon, ends_at=soon - timedelta(days=1)), format="json").status_code == 400
    staff_api.post(ADMIN, payload(), format="json")
    assert staff_api.post(ADMIN, payload(), format="json").status_code == 400  # duplicate slug


def test_drafts_are_not_public(staff_api, guest_api) -> None:
    created = staff_api.post(ADMIN, payload(is_active=False), format="json").json()["data"]
    assert created["state"] == "draft"
    assert guest_api.get("/api/surveys/").json()["data"] == []
    assert guest_api.get(f"/api/surveys/{created['slug']}/").status_code == 404


def test_public_detail_hides_nothing_sensitive(survey, guest_api) -> None:
    data = guest_api.get(f"/api/surveys/{survey['slug']}/").json()["data"]
    assert data["state"] == "open" and len(data["questions"]) == 4 and "responses" not in data


def test_submit_requires_login(survey, guest_api) -> None:
    assert submit(guest_api, survey).status_code in (401, 403)


def test_submit_stores_answers_and_returns_results(survey, user_api, other_api) -> None:
    response = submit(user_api, survey)
    assert response.status_code == 201 and response.json()["message"]
    results = response.json()["data"]["results"]
    assert results["responses_total"] == 1
    single = results["questions"][0]
    assert single["options"][0]["count"] == 1 and single["options"][0]["percent"] == 100
    assert results["questions"][2]["average"] == 5.0
    assert SurveyAnswer.objects.count() == 4
    submit(other_api, survey, answers(survey, single=1, multi=(0, 2), rating=3, text=""))
    final = user_api.get(f"/api/surveys/{survey['slug']}/results/").json()["data"]
    assert final["responses_total"] == 2 and final["questions"][2]["average"] == 4.0
    assert final["questions"][1]["options"][1]["count"] == 1
    assert "answers" not in final["questions"][3]  # free text is staff-only


def test_only_one_response_per_user(survey, user_api) -> None:
    submit(user_api, survey)
    assert submit(user_api, survey).status_code == 409
    assert user_api.get(f"/api/surveys/{survey['slug']}/mine/").json()["data"]["responded"] is True


def test_custom_thank_you_message(staff_api, user_api) -> None:
    created = staff_api.post(ADMIN, payload(slug="thanks", thank_you_message="کد تخفیف برای شما ارسال می‌شود"), format="json").json()["data"]
    assert submit(user_api, created).json()["message"] == "کد تخفیف برای شما ارسال می‌شود"


@pytest.mark.parametrize("mutate", [
    lambda a, s: a["answers"][0].update(options=[s["questions"][0]["options"][0]["id"], s["questions"][0]["options"][1]["id"]]),  # 2 for single
    lambda a, s: a["answers"][0].update(options=[999999]),  # foreign option
    lambda a, s: a["answers"][2].update(rating=9),  # rating out of range -> 400 from serializer
    lambda a, s: a["answers"].append({"question": 999999, "text": "x"}),  # foreign question
    lambda a, s: a["answers"].append(dict(a["answers"][0])),  # duplicate question
])
def test_invalid_answers_rejected_and_not_stored(survey, user_api, mutate) -> None:
    body = answers(survey)
    mutate(body, survey)
    assert submit(user_api, survey, body).status_code == 400
    assert Survey.objects.get().responses.count() == 0


def test_required_questions_enforced(survey, user_api) -> None:
    body = answers(survey)
    body["answers"] = [a for a in body["answers"] if a["question"] != survey["questions"][0]["id"]]
    assert submit(user_api, survey, body).status_code == 400
    assert Survey.objects.get().responses.count() == 0  # rolled back, user may retry
    assert submit(user_api, survey).status_code == 201


def test_optional_questions_may_be_skipped(survey, user_api) -> None:
    body = answers(survey)
    body["answers"] = body["answers"][:1] + body["answers"][2:3]
    assert submit(user_api, survey, body).status_code == 201


def test_closed_and_scheduled_surveys(staff_api, user_api, guest_api) -> None:
    past = timezone.now() - timedelta(days=2)
    ended = staff_api.post(ADMIN, payload(slug="old", starts_at=past - timedelta(days=5), ends_at=past), format="json").json()["data"]
    future = staff_api.post(ADMIN, payload(slug="soon", starts_at=timezone.now() + timedelta(days=3)), format="json").json()["data"]
    assert ended["state"] == "ended" and future["state"] == "scheduled"
    assert submit(user_api, ended).status_code == 400
    assert guest_api.get("/api/surveys/old/").json()["data"]["state"] == "ended"
    assert guest_api.get("/api/surveys/soon/").status_code == 404


def test_results_visibility_rules(survey, user_api, guest_api, staff_api) -> None:
    assert guest_api.get(f"/api/surveys/{survey['slug']}/results/").status_code == 403
    assert user_api.get(f"/api/surveys/{survey['slug']}/results/").status_code == 403  # has not answered yet
    submit(user_api, survey)
    assert user_api.get(f"/api/surveys/{survey['slug']}/results/").status_code == 200
    staff_api.patch(f"{ADMIN}{survey['id']}/", {**payload(show_results=False), "questions": [
        {"id": q["id"], "text": q["text"], "kind": q["kind"], "is_required": q["is_required"], "options": q["options"]} for q in survey["questions"]
    ]}, format="json")
    assert user_api.get(f"/api/surveys/{survey['slug']}/results/").status_code == 403


def test_featured_survey(staff_api, guest_api) -> None:
    assert guest_api.get("/api/surveys/featured/").json()["data"] is None
    staff_api.post(ADMIN, payload(slug="home-poll", is_featured=True), format="json")
    assert guest_api.get("/api/surveys/featured/").json()["data"]["slug"] == "home-poll"


def test_editing_keeps_ids_and_locks_answered_kinds(survey, staff_api, user_api) -> None:
    submit(user_api, survey)
    edited = payload()
    edited["questions"] = [
        {"id": q["id"], "text": q["text"] + " (ویرایش)", "kind": q["kind"], "is_required": q["is_required"],
         "options": [{"id": o["id"], "text": o["text"]} for o in q["options"]]}
        for q in survey["questions"]
    ]
    response = staff_api.put(f"{ADMIN}{survey['id']}/", edited, format="json")
    assert response.status_code == 200 and response.json()["data"]["questions"][0]["id"] == survey["questions"][0]["id"]
    assert SurveyAnswer.objects.count() == 4  # answers survived the edit
    edited["questions"][2]["kind"] = "text"
    assert staff_api.put(f"{ADMIN}{survey['id']}/", edited, format="json").status_code == 400
    assert SurveyAnswer.objects.count() == 4


def test_removed_options_and_questions_are_deleted(survey, staff_api) -> None:
    edited = payload()
    edited["questions"] = [{"id": survey["questions"][0]["id"], "text": "فقط یک سؤال", "kind": "single", "is_required": True,
                            "options": survey["questions"][0]["options"][:2]}]
    data = staff_api.put(f"{ADMIN}{survey['id']}/", edited, format="json").json()["data"]
    assert len(data["questions"]) == 1 and len(data["questions"][0]["options"]) == 2


def test_admin_results_include_text_and_export(survey, user_api, staff_api) -> None:
    submit(user_api, survey, answers(survey, text="ارسال سریع‌تر لطفاً"))
    results = staff_api.get(f"{ADMIN}{survey['id']}/results/").json()["data"]
    assert results["questions"][3]["answers"] == ["ارسال سریع‌تر لطفاً"]
    export = staff_api.get(f"{ADMIN}{survey['id']}/export/")
    body = export.content.decode("utf-8-sig")
    assert export["Content-Type"].startswith("text/csv") and "ارسال سریع‌تر لطفاً" in body and "09140000000" in body


def test_admin_list_counts_and_permission(survey, user_api, role_api) -> None:
    submit(user_api, survey)
    assert user_api.get(ADMIN).status_code == 403
    manager = role_api(SURVEY_MANAGE)
    row = manager.get(ADMIN).json()["data"]["results"][0]
    assert row["responses_total"] == 1 and row["questions_total"] == 4
    assert manager.delete(f"{ADMIN}{survey['id']}/").status_code in (200, 204)
