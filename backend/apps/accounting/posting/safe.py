import logging
from collections.abc import Callable

from django.db import transaction
from django.utils import timezone

from apps.accounting.models import JournalEntry, PostingFailure
from apps.accounting.services.journal import SourceRef
from apps.common.exceptions import DomainError

logger = logging.getLogger(__name__)


def _error_text(error: Exception) -> str:
    detail = getattr(error, "detail", None)
    return str(detail if detail is not None else error)[:500]


def _record_failure(source: SourceRef, error: Exception) -> None:
    failure, created = PostingFailure.objects.get_or_create(
        source_type=source.type, source_id=source.id, action=source.action, resolved_at__isnull=True, defaults={"error": _error_text(error)},
    )
    if not created:
        failure.error, failure.attempts = _error_text(error), failure.attempts + 1
        failure.save(update_fields=["error", "attempts", "updated_at"])


def try_post(source: SourceRef, build: Callable[[], JournalEntry | None]) -> JournalEntry | None:
    """Run a posting rule without ever breaking the business operation that triggered it.

    The rule runs in a savepoint; if it fails the failure is stored for the admin to fix and retry.
    """
    try:
        with transaction.atomic():
            entry = build()
    except DomainError as error:
        logger.warning("Posting skipped for %s %s %s: %s", source.type, source.id, source.action, _error_text(error))
        _record_failure(source, error)
        return None
    except Exception as error:  # noqa: BLE001 - accounting must never block a sale; the failure is stored and logged
        logger.exception("Posting crashed for %s %s %s", source.type, source.id, source.action)
        _record_failure(source, error)
        return None
    PostingFailure.objects.filter(source_type=source.type, source_id=source.id, action=source.action, resolved_at__isnull=True).update(resolved_at=timezone.now())
    return entry
