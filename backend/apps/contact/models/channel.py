from django.db import models

from apps.common.models import TimeStampedModel


class ChannelKind(models.TextChoices):
    """Every supported way to reach the shop; the storefront draws one icon per kind."""

    PHONE = "phone", "Phone"
    MOBILE = "mobile", "Mobile"
    FAX = "fax", "Fax"
    SMS = "sms", "SMS"
    EMAIL = "email", "Email"
    WEBSITE = "website", "Website"
    # Iranian messengers and platforms
    EITAA = "eitaa", "Eitaa"
    RUBIKA = "rubika", "Rubika"
    BALE = "bale", "Bale"
    SOROUSH = "soroush", "Soroush Plus"
    IGAP = "igap", "iGap"
    GAP = "gap", "Gap"
    APARAT = "aparat", "Aparat"
    # International messengers and social networks
    TELEGRAM = "telegram", "Telegram"
    WHATSAPP = "whatsapp", "WhatsApp"
    INSTAGRAM = "instagram", "Instagram"
    LINKEDIN = "linkedin", "LinkedIn"
    X = "x", "X (Twitter)"
    FACEBOOK = "facebook", "Facebook"
    YOUTUBE = "youtube", "YouTube"
    TIKTOK = "tiktok", "TikTok"
    SNAPCHAT = "snapchat", "Snapchat"
    PINTEREST = "pinterest", "Pinterest"
    THREADS = "threads", "Threads"
    REDDIT = "reddit", "Reddit"
    GITHUB = "github", "GitHub"
    SIGNAL = "signal", "Signal"
    SKYPE = "skype", "Skype"
    DISCORD = "discord", "Discord"
    VIBER = "viber", "Viber"
    LINE = "line", "Line"
    WECHAT = "wechat", "WeChat"


class ContactChannel(TimeStampedModel):
    """One contact channel shown on the contact page (a number, an address or a messenger id/link)."""

    kind = models.CharField(max_length=20, choices=ChannelKind.choices)
    label = models.CharField(max_length=60, blank=True, help_text="Optional caption, e.g. the department name.")
    value = models.CharField(max_length=300, help_text="Number, e-mail, username or full https link.")
    description = models.CharField(max_length=300, blank=True, help_text="Short note shown under the channel, e.g. when to use it.")
    sort_order = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ("sort_order", "id")

    def __str__(self) -> str:
        return f"{self.kind}: {self.value}"
