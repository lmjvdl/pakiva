import pytest

from apps.geo.models import Province
from apps.geo.tests.helpers import tehran_city

def address_payload() -> dict:
    city = tehran_city()
    return {
        "title": "خانه", "receiver_name": "علی", "receiver_mobile": "09121234567",
        "province": city.province_id, "city": city.pk, "postal_code": "1234567890", "address_line": "خیابان آزادی",
    }


@pytest.mark.django_db
def test_me_requires_auth(client) -> None:
    assert client.get("/api/accounts/me/").status_code in (401, 403)


@pytest.mark.django_db
def test_update_profile(auth_client) -> None:
    response = auth_client.patch("/api/accounts/me/", {"first_name": "رضا"}, format="json")
    assert response.status_code == 200 and response.json()["data"]["first_name"] == "رضا"


@pytest.mark.django_db
def test_first_address_default_and_single_default(auth_client) -> None:
    first = auth_client.post("/api/accounts/addresses/", address_payload(), format="json").json()["data"]
    assert first["is_default"] is True
    second = auth_client.post("/api/accounts/addresses/", {**address_payload(), "is_default": True}, format="json").json()["data"]
    listing = auth_client.get("/api/accounts/addresses/").json()["data"]
    defaults = [a["id"] for a in listing if a["is_default"]]
    assert defaults == [second["id"]]


@pytest.mark.django_db
def test_invalid_postal_code(auth_client) -> None:
    response = auth_client.post("/api/accounts/addresses/", {**address_payload(), "postal_code": "12"}, format="json")
    assert response.status_code == 400


@pytest.mark.django_db
def test_cannot_access_others_address(auth_client, superuser) -> None:
    from rest_framework.test import APIClient
    other = APIClient()
    other.force_authenticate(superuser)
    created = other.post("/api/accounts/addresses/", address_payload(), format="json").json()["data"]
    assert auth_client.get(f"/api/accounts/addresses/{created['id']}/").status_code == 404


@pytest.mark.django_db
def test_city_must_belong_to_selected_province(auth_client) -> None:
    other_province = Province.objects.exclude(pk=tehran_city().province_id).first()
    response = auth_client.post("/api/accounts/addresses/", {**address_payload(), "province": other_province.pk}, format="json")
    assert response.status_code == 400 and "city" in response.json()["errors"]


def _order_on(address_id: int, user, status: str):
    from apps.accounts.models import Address
    from apps.orders.models import Order

    return Order.objects.create(
        number=f"A{status}", user=user, address=Address.objects.get(pk=address_id), status=status, receiver_name="r", receiver_mobile="09120000000",
        province="p", city="c", postal_code="1234567890", address_line="a", items_total=1, total=1,
    )


@pytest.mark.django_db
def test_full_edit_is_allowed_without_an_active_order(auth_client) -> None:
    created = auth_client.post("/api/accounts/addresses/", address_payload(), format="json").json()["data"]
    assert created["is_locked"] is False
    response = auth_client.put(f"/api/accounts/addresses/{created['id']}/", {**address_payload(), "title": "محل کار", "address_line": "بلوار کشاورز، پلاک ۱۰"}, format="json")
    assert response.status_code == 200 and response.json()["data"]["title"] == "محل کار"


@pytest.mark.django_db
def test_active_order_locks_edit_and_delete_but_finished_one_does_not(auth_client, django_user_model) -> None:
    created = auth_client.post("/api/accounts/addresses/", address_payload(), format="json").json()["data"]
    user = django_user_model.objects.get(addresses__pk=created["id"])
    order = _order_on(created["id"], user, "paid")

    listed = auth_client.get("/api/accounts/addresses/").json()["data"][0]
    assert listed["is_locked"] is True
    assert auth_client.patch(f"/api/accounts/addresses/{created['id']}/", {"title": "x"}, format="json").status_code == 400
    assert auth_client.delete(f"/api/accounts/addresses/{created['id']}/").status_code == 400
    assert auth_client.patch(f"/api/accounts/addresses/{created['id']}/", {"is_default": True}, format="json").status_code == 200

    order.status = "delivered"
    order.save(update_fields=["status"])
    assert auth_client.patch(f"/api/accounts/addresses/{created['id']}/", {"title": "x"}, format="json").status_code == 200
