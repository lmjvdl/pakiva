from apps.sms.services.send import render_template, send_message_async, send_template

OTP_TEMPLATE = "otp_login"


def send_otp_sms(mobile: str, code: str) -> None:
    """Send the login code through the `otp_login` template, or as plain text when that template is missing or disabled."""
    if render_template(OTP_TEMPLATE, code=code) is None:
        send_message_async(mobile, f"کد ورود شما: {code}")
        return
    send_template(OTP_TEMPLATE, mobile, code=code)
