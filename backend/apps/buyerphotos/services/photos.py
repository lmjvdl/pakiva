from django.conf import settings
from django.core.files.uploadedfile import UploadedFile
from django.db import transaction

from apps.accounts.models import User
from apps.buyerphotos.models import PhotoSubmission, SubmissionPhoto
from apps.buyerphotos.selectors.photos import user_photo_count
from apps.catalog.models import Product
from apps.common import messages
from apps.common.exceptions import DomainError
from apps.common.models import ModerationStatus
from apps.common.moderation import initial_status
from apps.common.realtime import publish_event
from apps.common.uploads import is_valid_image_upload
from apps.reviews.selectors.reviews import has_purchased


def _validate(user: User, product: Product, files: list[UploadedFile]) -> None:
    if not files:
        raise DomainError(messages.BUYER_PHOTOS_NONE)
    if len(files) + user_photo_count(user, product) > settings.BUYER_PHOTOS_MAX_PER_PRODUCT:
        raise DomainError(messages.BUYER_PHOTOS_LIMIT)
    limit = settings.BUYER_PHOTO_MAX_MB * 1024 * 1024
    if not all(is_valid_image_upload(file, limit) for file in files):
        raise DomainError(messages.BUYER_PHOTOS_INVALID)
    if not has_purchased(user, product):
        raise DomainError(messages.BUYER_PHOTOS_NOT_PURCHASED, 403)


def create_submission(user: User, product: Product, files: list[UploadedFile], captions: list[str]) -> PhotoSubmission:
    """Store a batch of buyer photos (each shrunk and re-encoded by the model field); public once staff approve it."""
    _validate(user, product, files)
    with transaction.atomic():
        submission = PhotoSubmission.objects.create(user=user, product=product, status=initial_status())
        for index, file in enumerate(files):
            caption = captions[index] if index < len(captions) else ""
            SubmissionPhoto.objects.create(submission=submission, image=file, caption=caption, sort_order=index)
    if submission.status == ModerationStatus.PENDING:
        publish_event("pending_buyer_photos", f"تصویر جدید خریدار برای «{product.title}»")
    return submission
