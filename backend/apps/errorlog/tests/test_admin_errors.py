from datetime import timedelta
from unittest.mock import patch

import pytest
from django.utils import timezone
from rest_framework.test import APIClient

from apps.accounts.models import User
from apps.errorlog.models import ErrorEvent, ErrorOperation, ErrorReason, ErrorSource
from apps.errorlog.services.record import MAX_DETAIL_CHARS, record_error

URL = "/api/admin/errors/events/"


@pytest.fixture
def admin(db) -> APIClient:
    client = APIClient()
    client.force_authenticate(User.objects.create_superuser(username="root", password="pw-123456"))
    return client


def _event(**extra) -> ErrorEvent:
    values = {"source": ErrorSource.POSTEX, "operation": ErrorOperation.QUOTE, "reason": ErrorReason.TIMEOUT, "detail": "slow"}
    return ErrorEvent.objects.create(**{**values, **extra})


@pytest.mark.django_db
def test_record_error_stores_user_snapshot_and_truncates_detail() -> None:
    user = User.objects.create(username="09120000000", mobile="09120000000")
    record_error(
        source=ErrorSource.POSTEX, operation=ErrorOperation.REGISTER, reason=ErrorReason.HTTP_ERROR, detail="x" * 5000, http_status=502,
        user=user, order_number="PK1", context={"parcel_no": 5},
    )
    event = ErrorEvent.objects.get()
    assert len(event.detail) == MAX_DETAIL_CHARS and event.user_mobile == "09120000000" and event.http_status == 502
    assert event.order_number == "PK1" and event.context == {"parcel_no": 5} and not event.is_resolved


@pytest.mark.django_db
def test_record_error_never_raises_and_keeps_the_transaction_usable() -> None:
    with patch("apps.errorlog.services.record.ErrorEvent.objects.create", side_effect=RuntimeError("db down")):
        record_error(source=ErrorSource.POSTEX, operation=ErrorOperation.QUOTE, reason=ErrorReason.TIMEOUT)
    assert ErrorEvent.objects.count() == 0
    record_error(source=ErrorSource.POSTEX, operation=ErrorOperation.QUOTE, reason=ErrorReason.TIMEOUT)
    assert ErrorEvent.objects.count() == 1


@pytest.mark.django_db
def test_list_is_newest_first_with_labels_and_user(admin) -> None:
    old = _event(user_mobile="09111111111")
    ErrorEvent.objects.filter(pk=old.pk).update(created_at=timezone.now() - timedelta(days=2))
    new = _event(reason=ErrorReason.CONNECTION, user_mobile="09122222222", order_number="PK9")
    rows = admin.get(URL).json()["data"]["results"]
    assert [r["id"] for r in rows] == [new.pk, old.pk]
    assert rows[0]["source_label"] == "پستکس" and rows[0]["operation_label"] and rows[0]["reason_label"]
    assert rows[0]["user_mobile"] == "09122222222" and rows[0]["order_number"] == "PK9" and rows[0]["created_at"]


@pytest.mark.django_db
def test_filters_and_search(admin) -> None:
    _event(reason=ErrorReason.TIMEOUT, user_mobile="09111111111")
    quote = _event(reason=ErrorReason.CONNECTION, operation=ErrorOperation.REGISTER, order_number="PK7")
    ids = lambda params: [r["id"] for r in admin.get(URL, params).json()["data"]["results"]]  # noqa: E731
    assert ids({"operation": "register"}) == [quote.pk]
    assert ids({"reason": "timeout"}) != [quote.pk]
    assert ids({"search": "PK7"}) == [quote.pk]
    assert len(ids({"search": "09111111111"})) == 1
    assert ids({"is_resolved": "true"}) == []


@pytest.mark.django_db
def test_detail_exposes_full_context(admin) -> None:
    event = _event(context={"destination_city": "تهران"}, detail="gateway timeout", http_status=504)
    data = admin.get(f"{URL}{event.pk}/").json()["data"]
    assert data["context"] == {"destination_city": "تهران"} and data["detail"] == "gateway timeout" and data["http_status"] == 504


@pytest.mark.django_db
def test_only_resolved_flag_is_editable_and_events_can_be_deleted(admin) -> None:
    event = _event()
    admin.patch(f"{URL}{event.pk}/", {"is_resolved": True, "detail": "tampered", "user_mobile": "09999999999"}, format="json")
    event.refresh_from_db()
    assert event.is_resolved and event.detail == "slow" and event.user_mobile == ""
    assert admin.delete(f"{URL}{event.pk}/").status_code == 200
    assert not ErrorEvent.objects.exists()


@pytest.mark.django_db
def test_summary_and_resolve_all(admin) -> None:
    _event()
    _event(is_resolved=True)
    old = _event()
    ErrorEvent.objects.filter(pk=old.pk).update(created_at=timezone.now() - timedelta(days=3))
    assert admin.get(f"{URL}summary/").json()["data"] == {"total": 3, "unresolved": 2, "recent": 2}
    response = admin.post(f"{URL}resolve-all/")
    assert response.status_code == 200 and response.json()["message"]
    assert not ErrorEvent.objects.filter(is_resolved=False).exists()


@pytest.mark.django_db
def test_non_admin_is_rejected() -> None:
    client = APIClient()
    client.force_authenticate(User.objects.create(username="c", mobile="09120000000"))
    assert client.get(URL).status_code == 403
    assert client.get(f"{URL}summary/").status_code == 403
    assert client.post(f"{URL}resolve-all/").status_code == 403
