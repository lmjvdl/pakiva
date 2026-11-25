from apps.sms.services.send import send_message_async


def send_sms(mobile: str, text: str) -> None:
    """Send a transactional SMS (OTP) through the configured provider."""
    send_message_async(mobile, text)
