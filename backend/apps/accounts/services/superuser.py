from django.contrib.auth import get_user_model


def ensure_superuser(username: str, password: str) -> bool:
    """Create the superuser if missing. Returns True when a user was created."""
    user_model = get_user_model()
    if user_model.objects.filter(username=username).exists():
        return False
    user_model.objects.create_superuser(username=username, password=password)
    return True
