import io

import pytest
from django.core.files.uploadedfile import SimpleUploadedFile
from PIL import Image

from apps.buyerphotos.codenames import BUYER_PHOTO_MODERATE
from apps.buyerphotos.models import PhotoSubmission, SubmissionPhoto
from apps.common.models import ModerationStatus

pytestmark = pytest.mark.django_db


def url(product, suffix: str = "") -> str:
    return f"/api/buyer-photos/products/{product.slug}/{suffix}"


def photo(name: str = "a.jpg", size: tuple[int, int] = (40, 30)) -> SimpleUploadedFile:
    buffer = io.BytesIO()
    Image.new("RGB", size, "white").save(buffer, "JPEG")
    return SimpleUploadedFile(name, buffer.getvalue(), content_type="image/jpeg")


def upload(api, product, count: int = 1, captions: list[str] | None = None):
    return api.post(url(product), {"photos": [photo(f"p{i}.jpg") for i in range(count)], "captions": captions or []}, format="multipart")


@pytest.fixture(autouse=True)
def _media(settings, tmp_path) -> None:
    settings.MEDIA_ROOT = tmp_path


@pytest.fixture
def bought(community_customer, product, make_order) -> None:
    make_order(community_customer, product)


def test_buyer_upload_is_pending_hidden_and_notifies_staff(user_api, guest_api, product, bought, monkeypatch) -> None:
    events: list[str] = []
    monkeypatch.setattr("apps.buyerphotos.services.photos.publish_event", lambda key, message: events.append(key))
    response = upload(user_api, product, 2, ["نمای جلو", "نمای پشت"])
    assert response.status_code == 201, response.json()
    assert response.json()["data"]["status"] == "pending" and response.json()["message"]
    assert events == ["pending_buyer_photos"]
    assert guest_api.get(url(product)).json()["data"]["count"] == 0
    submission = PhotoSubmission.objects.get()
    submission.status = ModerationStatus.APPROVED
    submission.save()
    listing = guest_api.get(url(product)).json()["data"]
    assert listing["count"] == 2
    assert {item["caption"] for item in listing["results"]} == {"نمای جلو", "نمای پشت"}
    assert "mobile" not in str(listing)


def test_only_buyers_can_upload(user_api, product) -> None:
    response = upload(user_api, product)
    assert response.status_code == 403 and response.json()["message"]
    assert not SubmissionPhoto.objects.exists()


def test_guests_cannot_upload(guest_api, product) -> None:
    assert upload(guest_api, product).status_code in (401, 403)


def test_limit_is_four_photos_per_user_and_product(user_api, product, bought) -> None:
    assert upload(user_api, product, 3).status_code == 201
    assert upload(user_api, product, 2).status_code == 400
    assert upload(user_api, product, 1).status_code == 201
    assert upload(user_api, product, 1).status_code == 400
    mine = user_api.get(url(product, "mine/")).json()["data"]
    assert mine["remaining"] == 0 and mine["has_purchased"] is True


def test_rejected_photos_free_the_quota(user_api, product, bought) -> None:
    upload(user_api, product, 4)
    PhotoSubmission.objects.update(status=ModerationStatus.REJECTED)
    assert upload(user_api, product, 4).status_code == 201


def test_non_image_and_missing_files_are_rejected(user_api, product, bought) -> None:
    fake = SimpleUploadedFile("evil.jpg", b"not an image", content_type="image/jpeg")
    assert user_api.post(url(product), {"photos": [fake]}, format="multipart").status_code == 400
    assert user_api.post(url(product), {}, format="multipart").status_code == 400


def test_oversized_upload_is_rejected(user_api, product, bought, settings) -> None:
    settings.BUYER_PHOTO_MAX_MB = 0
    assert upload(user_api, product).status_code == 400


def test_links_in_captions_are_rejected(user_api, product, bought) -> None:
    assert upload(user_api, product, 1, ["بخرید www.spam.com"]).status_code == 400


def test_stored_photo_is_shrunk_and_recompressed(user_api, product, bought) -> None:
    big = photo("big.jpg", (3200, 2400))
    user_api.post(url(product), {"photos": [big]}, format="multipart")
    stored = SubmissionPhoto.objects.get().image
    with Image.open(stored.path) as image:
        assert image.format == "WEBP" and max(image.size) == 1600
    assert stored.size < big.size


def test_user_deletes_own_submission_only(user_api, other_api, product, bought) -> None:
    upload(user_api, product)
    pk = PhotoSubmission.objects.get().pk
    assert other_api.delete(f"/api/buyer-photos/{pk}/").status_code == 404
    assert user_api.delete(f"/api/buyer-photos/{pk}/").status_code == 200
    assert not PhotoSubmission.objects.exists()


def test_staff_moderates_and_stats(staff_api, user_api, product, bought) -> None:
    upload(user_api, product)
    pk = PhotoSubmission.objects.get().pk
    base = "/api/admin/community/buyer-photos/"
    assert staff_api.get(base).json()["data"]["results"][0]["photos"]
    assert staff_api.post(f"{base}{pk}/moderate/", {"status": "rejected"}, format="json").status_code == 400
    assert staff_api.post(f"{base}{pk}/moderate/", {"status": "approved"}, format="json").status_code == 200
    assert staff_api.get(base + "stats/").json()["data"]["approved"] == 1


def test_moderation_needs_the_permission(role_api, user_api, product, bought) -> None:
    upload(user_api, product)
    assert role_api().get("/api/admin/community/buyer-photos/").status_code == 403
    assert role_api(BUYER_PHOTO_MODERATE).get("/api/admin/community/buyer-photos/").status_code == 200
