import logging
from typing import Protocol

import httpx
from django.conf import settings

from apps.sms.models import SmsProvider, SmsProviderKind

logger = logging.getLogger(__name__)


class SmsSendError(Exception):
    """Provider rejected or failed to send a message."""


class SmsBackend(Protocol):
    def send(self, mobile: str, text: str) -> str:
        """Send a message; return the provider's raw response."""


class ConsoleBackend:
    """Logs messages instead of sending them (development)."""

    def __init__(self, provider: SmsProvider | None = None) -> None:
        self.provider = provider

    def send(self, mobile: str, text: str) -> str:
        logger.info("SMS to %s: %s", mobile, text)
        return "logged"


class KavenegarBackend:
    """Kavenegar REST API (https://kavenegar.com/rest.html)."""

    def __init__(self, provider: SmsProvider) -> None:
        self.provider = provider

    def send(self, mobile: str, text: str) -> str:
        url = f"https://api.kavenegar.com/v1/{self.provider.api_key}/sms/send.json"
        params = {"receptor": mobile, "message": text}
        if self.provider.sender:
            params["sender"] = self.provider.sender
        response = httpx.post(url, data=params, timeout=settings.EXTERNAL_HTTP_TIMEOUT)
        body = response.text
        if response.status_code != 200:
            raise SmsSendError(body)
        return body


class MelipayamakBackend:
    """Melipayamak REST API (SendSMS)."""

    URL = "https://rest.payamak-panel.com/api/SendSMS/SendSMS"

    def __init__(self, provider: SmsProvider) -> None:
        self.provider = provider

    def send(self, mobile: str, text: str) -> str:
        payload = {
            "username": self.provider.username, "password": self.provider.password,
            "to": mobile, "from": self.provider.sender, "text": text,
        }
        response = httpx.post(self.URL, json=payload, timeout=settings.EXTERNAL_HTTP_TIMEOUT)
        body = response.text
        if response.status_code != 200:
            raise SmsSendError(body)
        return body


_BACKENDS = {
    SmsProviderKind.CONSOLE: ConsoleBackend,
    SmsProviderKind.KAVENEGAR: KavenegarBackend,
    SmsProviderKind.MELIPAYAMAK: MelipayamakBackend,
}


def build_backend(provider: SmsProvider | None) -> SmsBackend:
    """Instantiate the backend for a provider (console when none is configured)."""
    if provider is None:
        return ConsoleBackend()
    return _BACKENDS[provider.kind](provider)
