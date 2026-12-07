import pytest
from django.core.exceptions import ValidationError
from django.core.files.uploadedfile import SimpleUploadedFile
from rest_framework.test import APIClient

from apps.accounts.models import User
from apps.contact.models import ChannelGroup, ChannelType, ContactChannel
from apps.contact.services.links import build_href, normalize_value

SVG = b'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"><rect width="1" height="1"/></svg>'


@pytest.fixture
def admin(db) -> APIClient:
    client = APIClient()
    client.force_authenticate(User.objects.create_superuser(username="root", password="pw-123456"))
    return client


def kind(key: str) -> ChannelType:
    return ChannelType.objects.get(key=key)


@pytest.mark.django_db
@pytest.mark.parametrize(("key", "value", "href"), [
    ("telegram", "@homeplus", "https://t.me/homeplus"),
    ("eitaa", "homeplus", "https://eitaa.com/homeplus"),
    ("rubika", "homeplus", "https://rubika.ir/homeplus"),
    ("bale", "homeplus", "https://ble.ir/homeplus"),
    ("soroush", "homeplus", "https://splus.ir/homeplus"),
    ("whatsapp", "09121234567", "https://wa.me/989121234567"),
    ("viber", "+989121234567", "viber://chat?number=%2B989121234567"),
    ("phone", "021-12345678", "tel:02112345678"),
    ("sms", "09121234567", "sms:09121234567"),
    ("email", "info@example.com", "mailto:info@example.com"),
    ("wechat", "homeplus", ""),
    ("instagram", "https://instagram.com/homeplus", "https://instagram.com/homeplus"),
])
def test_href_building(key: str, value: str, href: str) -> None:
    channel_type = kind(key)
    assert build_href(channel_type, normalize_value(channel_type, value)) == href


@pytest.mark.django_db
@pytest.mark.parametrize(("key", "value"), [
    ("telegram", "javascript:alert(1)"),
    ("telegram", "a b"),
    ("website", "ftp://example.com"),
    ("email", "not-an-email"),
    ("phone", "abc"),
])
def test_invalid_values_rejected(key: str, value: str) -> None:
    with pytest.raises(ValidationError):
        normalize_value(kind(key), value)


@pytest.mark.django_db
def test_defaults_cover_iranian_messengers_and_all_have_logos() -> None:
    iranian = ChannelGroup.objects.get(title="پیام‌رسان‌های ایرانی")
    assert set(iranian.types.values_list("key", flat=True)) == {"eitaa", "rubika", "bale", "soroush", "igap", "gap", "aparat"}
    assert all(t.logo and t.logo.name for t in ChannelType.objects.all())


@pytest.mark.django_db
def test_public_lists_active_channels_in_group_order() -> None:
    ContactChannel.objects.create(type=kind("telegram"), value="b", sort_order=2)
    ContactChannel.objects.create(type=kind("eitaa"), value="a", sort_order=1)
    ContactChannel.objects.create(type=kind("bale"), value="off", is_active=False)
    data = APIClient().get("/api/content/contact/").json()["data"]
    assert [c["value"] for c in data["channels"]] == ["a", "b"]
    first = data["channels"][0]
    assert first["href"] == "https://eitaa.com/a" and first["name"] == "ایتا" and first["logo"].endswith(".svg")
    assert [g["title"] for g in data["groups"]][:2] == ["تماس مستقیم", "پیام‌رسان‌های ایرانی"]


@pytest.mark.django_db
def test_inactive_type_or_group_hides_its_channels() -> None:
    ContactChannel.objects.create(type=kind("eitaa"), value="a")
    ChannelType.objects.filter(key="eitaa").update(is_active=False)
    assert APIClient().get("/api/content/contact/").json()["data"]["channels"] == []


@pytest.mark.django_db
def test_admin_manages_page_and_channels(admin) -> None:
    assert admin.put("/api/admin/content/contact/", {"title": "تماس", "address": "تهران"}, format="json").status_code == 200
    assert APIClient().get("/api/content/contact/").json()["data"]["address"] == "تهران"
    created = admin.post("/api/admin/content/contact-channels/", {"type": kind("rubika").pk, "value": "@shop", "description": "پاسخ سریع"}, format="json")
    assert created.status_code == 201 and created.json()["data"]["value"] == "shop"
    bad = admin.post("/api/admin/content/contact-channels/", {"type": kind("telegram").pk, "value": "javascript:x"}, format="json")
    assert bad.status_code == 400


@pytest.mark.django_db
def test_admin_creates_a_new_type_with_logo_and_group(admin) -> None:
    group = admin.post("/api/admin/content/contact-groups/", {"title": "گروه تازه", "sort_order": 9}, format="json").json()["data"]["id"]
    payload = {"key": "newgram", "name": "نیوگرام", "group": group, "value_type": "handle", "link_template": "https://newgram.ir/{value}",
               "action": "chat", "action_label": "شروع گفتگو", "logo": SimpleUploadedFile("l.svg", SVG, "image/svg+xml")}
    created = admin.post("/api/admin/content/contact-channel-types/", payload, format="multipart")
    assert created.status_code == 201, created.content
    channel = admin.post("/api/admin/content/contact-channels/", {"type": created.json()["data"]["id"], "value": "shop"}, format="json")
    assert channel.json()["data"]["href"] == "https://newgram.ir/shop"


@pytest.mark.django_db
@pytest.mark.parametrize("content", [b"<svg><script>alert(1)</script></svg>", b'<svg onload="x()"></svg>', b"not an image"])
def test_unsafe_logos_rejected(admin, content: bytes) -> None:
    payload = {"key": "bad", "name": "بد", "group": ChannelGroup.objects.first().pk, "logo": SimpleUploadedFile("l.svg", content, "image/svg+xml")}
    assert admin.post("/api/admin/content/contact-channel-types/", payload, format="multipart").status_code == 400


@pytest.mark.django_db
def test_in_use_group_and_type_cannot_be_deleted(admin) -> None:
    ContactChannel.objects.create(type=kind("eitaa"), value="a")
    assert admin.delete(f"/api/admin/content/contact-channel-types/{kind('eitaa').pk}/").status_code == 400
    assert admin.delete(f"/api/admin/content/contact-groups/{kind('eitaa').group_id}/").status_code == 400


@pytest.mark.django_db
def test_admin_endpoints_require_permission() -> None:
    client = APIClient()
    for url in ("contact/", "contact-channels/", "contact-channel-types/", "contact-groups/"):
        assert client.post(f"/api/admin/content/{url}", {}, format="json").status_code in (401, 403)
