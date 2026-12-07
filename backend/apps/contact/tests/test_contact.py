import pytest
from django.core.exceptions import ValidationError
from rest_framework.test import APIClient

from apps.accounts.models import User
from apps.contact.models import ChannelKind, ContactChannel
from apps.contact.services.links import build_href, normalize_value


@pytest.fixture
def admin(db) -> APIClient:
    client = APIClient()
    client.force_authenticate(User.objects.create_superuser(username="root", password="pw-123456"))
    return client


@pytest.mark.parametrize(("kind", "value", "href"), [
    (ChannelKind.TELEGRAM, "@homeplus", "https://t.me/homeplus"),
    (ChannelKind.EITAA, "homeplus", "https://eitaa.com/homeplus"),
    (ChannelKind.RUBIKA, "homeplus", "https://rubika.ir/homeplus"),
    (ChannelKind.BALE, "homeplus", "https://ble.ir/homeplus"),
    (ChannelKind.SOROUSH, "homeplus", "https://splus.ir/homeplus"),
    (ChannelKind.WHATSAPP, "09121234567", "https://wa.me/989121234567"),
    (ChannelKind.PHONE, "021-12345678", "tel:02112345678"),
    (ChannelKind.SMS, "09121234567", "sms:09121234567"),
    (ChannelKind.EMAIL, "info@example.com", "mailto:info@example.com"),
    (ChannelKind.WECHAT, "homeplus", ""),
    (ChannelKind.INSTAGRAM, "https://instagram.com/homeplus", "https://instagram.com/homeplus"),
])
def test_href_building(kind: str, value: str, href: str) -> None:
    assert build_href(kind, normalize_value(kind, value)) == href


@pytest.mark.parametrize(("kind", "value"), [
    (ChannelKind.TELEGRAM, "javascript:alert(1)"),
    (ChannelKind.TELEGRAM, "a b"),
    (ChannelKind.WEBSITE, "ftp://example.com"),
    (ChannelKind.EMAIL, "not-an-email"),
    (ChannelKind.PHONE, "abc"),
])
def test_invalid_values_rejected(kind: str, value: str) -> None:
    with pytest.raises(ValidationError):
        normalize_value(kind, value)


@pytest.mark.django_db
def test_public_lists_only_active_channels_in_order() -> None:
    ContactChannel.objects.create(kind="telegram", value="b", sort_order=2)
    ContactChannel.objects.create(kind="eitaa", value="a", sort_order=1)
    ContactChannel.objects.create(kind="bale", value="off", is_active=False)
    data = APIClient().get("/api/content/contact/").json()["data"]
    assert [c["value"] for c in data["channels"]] == ["a", "b"]
    assert data["channels"][0]["href"] == "https://eitaa.com/a"
    assert data["title"]


@pytest.mark.django_db
def test_admin_manages_page_and_channels(admin) -> None:
    saved = admin.put("/api/admin/content/contact/", {"title": "تماس", "address": "تهران"}, format="json")
    assert saved.status_code == 200
    assert APIClient().get("/api/content/contact/").json()["data"]["address"] == "تهران"
    created = admin.post("/api/admin/content/contact-channels/", {"kind": "rubika", "value": "@shop", "description": "پاسخ در کمتر از یک ساعت"}, format="json")
    assert created.status_code == 201
    assert created.json()["data"]["value"] == "shop"
    assert APIClient().get("/api/content/contact/").json()["data"]["channels"][0]["description"] == "پاسخ در کمتر از یک ساعت"
    bad = admin.post("/api/admin/content/contact-channels/", {"kind": "telegram", "value": "javascript:x"}, format="json")
    assert bad.status_code == 400


@pytest.mark.django_db
def test_admin_endpoints_require_permission() -> None:
    client = APIClient()
    assert client.put("/api/admin/content/contact/", {}, format="json").status_code in (401, 403)
    assert client.post("/api/admin/content/contact-channels/", {}, format="json").status_code in (401, 403)
