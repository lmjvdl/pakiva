from django.contrib.auth.models import AbstractBaseUser

ANONYMOUS_NAME = "کاربر هوم‌پلاس"


def public_display_name(user: AbstractBaseUser | None) -> str:
    """Privacy-safe name for public content: first name and last-name initial, never the mobile number."""
    if user is None:
        return ANONYMOUS_NAME
    first, last = user.first_name.strip(), user.last_name.strip()
    if first and last:
        return f"{first} {last[0]}."
    return first or ANONYMOUS_NAME
