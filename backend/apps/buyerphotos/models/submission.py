from django.conf import settings
from django.db import models

from apps.common.fields import WebPImageField
from apps.common.models import ModeratedModel

# Stored copies are capped to this edge and quality: sharp on a full-screen phone view, a fraction of the upload size.
PHOTO_MAX_SIDE = 1600
PHOTO_QUALITY = 80


class PhotoSubmission(ModeratedModel):
    """One batch of buyer photos for a product; staff approve or reject the batch as a whole."""

    product = models.ForeignKey("catalog.Product", on_delete=models.CASCADE, related_name="photo_submissions")
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="photo_submissions")

    class Meta:
        ordering = ("-created_at", "-id")
        indexes = [models.Index(fields=["product", "status", "-created_at"], name="photosub_product_status_idx")]

    def __str__(self) -> str:
        return f"{self.product_id}:{self.user_id}"


class SubmissionPhoto(models.Model):
    """A single photo with the buyer's description."""

    submission = models.ForeignKey(PhotoSubmission, on_delete=models.CASCADE, related_name="photos")
    image = WebPImageField(upload_to="buyer-photos/", max_side=PHOTO_MAX_SIDE, quality=PHOTO_QUALITY)
    caption = models.CharField(max_length=200, blank=True)
    sort_order = models.PositiveSmallIntegerField(default=0)

    class Meta:
        ordering = ("sort_order", "id")
