import pytest

URL = "/api/admin/tours/"


@pytest.mark.django_db
def test_a_tour_is_remembered_per_staff_member(role_api, staff_api) -> None:
    seller = role_api("inventory.counter.sell")
    assert seller.get(URL).json()["data"] == {}
    assert seller.post(URL, {"tour": "inventory-counter"}, format="json").json()["data"] == {"inventory-counter": 1}
    assert seller.post(URL, {"tour": "inventory-counter", "version": 2}, format="json").json()["data"] == {"inventory-counter": 2}
    assert seller.get(URL).json()["data"] == {"inventory-counter": 2}
    assert staff_api.get(URL).json()["data"] == {}


@pytest.mark.django_db
def test_tours_are_for_staff_only(user_api, guest_api) -> None:
    assert user_api.get(URL).status_code == 403
    assert guest_api.post(URL, {"tour": "x"}, format="json").status_code in (401, 403)
