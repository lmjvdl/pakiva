"""Base settings shared by every environment. All deployment values come from env."""
from datetime import timedelta
from pathlib import Path

import environ

BASE_DIR = Path(__file__).resolve().parent.parent.parent

env = environ.Env()
environ.Env.read_env(BASE_DIR / ".env")

SECRET_KEY = env("DJANGO_SECRET_KEY")
DEBUG = env.bool("DJANGO_DEBUG", default=False)
ALLOWED_HOSTS = env.list("DJANGO_ALLOWED_HOSTS", default=[])

INSTALLED_APPS = [
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    "channels",
    "rest_framework",
    "django_filters",
    "corsheaders",
    "drf_spectacular",
    "rest_framework_simplejwt.token_blacklist",
    "apps.common",
    "apps.geo",
    "apps.accounts",
    "apps.rbac",
    "apps.permissions",
    "apps.brands",
    "apps.owners",
    "apps.catalog",
    "apps.inventory",
    "apps.accounting",
    "apps.treasury",
    "apps.installments",
    "apps.documents",
    "apps.alerts",
    "apps.marketing",
    "apps.sms",
    "apps.shipping",
    "apps.errorlog",
    "apps.auditlog",
    "apps.notifications",
    "apps.payments",
    "apps.cart",
    "apps.orders",
    "apps.tickets",
    "apps.articles",
    "apps.banners",
    "apps.contact",
    "apps.reviews",
    "apps.buyerphotos",
    "apps.qa",
    "apps.comments",
    "apps.surveys",
    "apps.feedback",
    "apps.returns",
    "apps.reports",
    "apps.marketplace",
    "apps.seo",
]

MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "apps.common.middleware.RealIpMiddleware",
    "apps.common.middleware.SecurityHeadersMiddleware",
    "apps.common.middleware.DeleteEnvelopeMiddleware",
    "whitenoise.middleware.WhiteNoiseMiddleware",
    "corsheaders.middleware.CorsMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
    "apps.auditlog.middleware.AdminAuditMiddleware",
]

ROOT_URLCONF = "config.urls"
WSGI_APPLICATION = "config.wsgi.application"
ASGI_APPLICATION = "config.asgi.application"

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ]
        },
    }
]

DATABASES = {"default": env.db("DATABASE_URL", default=f"sqlite:///{BASE_DIR / 'db.sqlite3'}")}
if DATABASES["default"]["ENGINE"].endswith("sqlite3"):
    # Local runs on SQLite: wait for locks instead of failing and use WAL so readers do not block the writer.
    DATABASES["default"].setdefault("OPTIONS", {}).update(
        {"timeout": 20, "init_command": "PRAGMA journal_mode=WAL;", "transaction_mode": "IMMEDIATE"}
    )
DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"
AUTH_USER_MODEL = "accounts.User"

AUTH_PASSWORD_VALIDATORS = [
    {"NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator"},
    {"NAME": "django.contrib.auth.password_validation.MinimumLengthValidator"},
    {"NAME": "django.contrib.auth.password_validation.CommonPasswordValidator"},
    {"NAME": "django.contrib.auth.password_validation.NumericPasswordValidator"},
]

LANGUAGE_CODE = "fa"
TIME_ZONE = "Asia/Tehran"
USE_I18N = True
USE_TZ = True

STATIC_URL = "/static/"
STATIC_ROOT = BASE_DIR / "staticfiles"
MEDIA_URL = "/media/"
MEDIA_ROOT = BASE_DIR / "media"

REST_FRAMEWORK = {
    # `?format=` is a feed parameter, not a DRF renderer override.
    "URL_FORMAT_OVERRIDE": None,
    "DEFAULT_AUTHENTICATION_CLASSES": ["rest_framework_simplejwt.authentication.JWTAuthentication"],
    "DEFAULT_PERMISSION_CLASSES": ["rest_framework.permissions.IsAuthenticatedOrReadOnly"],
    "DEFAULT_FILTER_BACKENDS": [
        "django_filters.rest_framework.DjangoFilterBackend",
        "rest_framework.filters.SearchFilter",
        "rest_framework.filters.OrderingFilter",
    ],
    "DEFAULT_PAGINATION_CLASS": "apps.common.pagination.StandardPagination",
    "PAGE_SIZE": env.int("API_PAGE_SIZE", default=20),
    "DEFAULT_SCHEMA_CLASS": "drf_spectacular.openapi.AutoSchema",
    "EXCEPTION_HANDLER": "apps.common.exceptions.api_exception_handler",
    "DEFAULT_RENDERER_CLASSES": ["apps.common.renderers.EnvelopeRenderer"],
    # Throttles key on REMOTE_ADDR (set from the proxy's X-Real-IP by RealIpMiddleware), never on the
    # client-controlled X-Forwarded-For chain, which would let an attacker reset limits per request.
    "NUM_PROXIES": 0,
    "DEFAULT_THROTTLE_CLASSES": [
        "apps.common.throttles.VisitorAnonThrottle",
        "apps.common.throttles.VisitorUserThrottle",
    ],
    "DEFAULT_THROTTLE_RATES": {
        "anon": env("THROTTLE_ANON", default="120/min"),
        "user": env("THROTTLE_USER", default="600/min"),
    },
}

SIMPLE_JWT = {
    "ACCESS_TOKEN_LIFETIME": timedelta(minutes=env.int("JWT_ACCESS_MINUTES", default=15)),
    "REFRESH_TOKEN_LIFETIME": timedelta(days=env.int("JWT_REFRESH_DAYS", default=14)),
    "ROTATE_REFRESH_TOKENS": True,
    "BLACKLIST_AFTER_ROTATION": True,
}
# Parallel refreshes of the same token inside this window share one rotation instead of logging the user out.
JWT_REFRESH_GRACE_SECONDS = env.int("JWT_REFRESH_GRACE_SECONDS", default=30)

SPECTACULAR_SETTINGS = {"TITLE": "HomePlus API", "VERSION": "1.0.0", "SERVE_INCLUDE_SCHEMA": False}

CORS_ALLOWED_ORIGINS = env.list("CORS_ALLOWED_ORIGINS", default=[])
CSRF_TRUSTED_ORIGINS = env.list("CSRF_TRUSTED_ORIGINS", default=[])

REDIS_URL = env("REDIS_URL", default="redis://localhost:6379/0")
CACHES = {"default": {"BACKEND": "django_redis.cache.RedisCache", "LOCATION": REDIS_URL}}

CHANNEL_LAYERS = {
    "default": {
        "BACKEND": "channels_redis.core.RedisChannelLayer",
        # The layer blocks up to 5 s waiting for a message; redis-py's own 5 s read timeout would close every idle socket.
        "CONFIG": {"hosts": [{"address": env("CHANNELS_REDIS_URL", default=REDIS_URL.replace("/0", "/2")), "socket_timeout": 30}]},
    }
}

CELERY_BROKER_URL = env("CELERY_BROKER_URL", default=REDIS_URL)
CELERY_RESULT_BACKEND = env("CELERY_RESULT_BACKEND", default=REDIS_URL)
CELERY_TIMEZONE = TIME_ZONE
CELERY_TASK_ALWAYS_EAGER = env.bool("CELERY_TASK_ALWAYS_EAGER", default=False)

ADMIN_LOGIN_PATH = "admin/login/"

SEED_SUPERUSER_USERNAME = env("SEED_SUPERUSER_USERNAME", default="")
SEED_SUPERUSER_PASSWORD = env("SEED_SUPERUSER_PASSWORD", default="")

OTP_LENGTH = env.int("OTP_LENGTH", default=5)
OTP_TTL_SECONDS = env.int("OTP_TTL_SECONDS", default=120)
OTP_COOLDOWN_SECONDS = env.int("OTP_COOLDOWN_SECONDS", default=60)
OTP_MAX_REQUESTS_PER_HOUR = env.int("OTP_MAX_REQUESTS_PER_HOUR", default=5)
OTP_MAX_VERIFY_ATTEMPTS = env.int("OTP_MAX_VERIFY_ATTEMPTS", default=5)
REST_FRAMEWORK["DEFAULT_THROTTLE_RATES"]["presence"] = env("THROTTLE_PRESENCE", default="30/min")
REST_FRAMEWORK["DEFAULT_THROTTLE_RATES"]["login"] = env("THROTTLE_LOGIN", default="10/min")
REST_FRAMEWORK["DEFAULT_THROTTLE_RATES"]["community"] = env("THROTTLE_COMMUNITY", default="20/hour")
REST_FRAMEWORK["DEFAULT_THROTTLE_RATES"]["feedback"] = env("THROTTLE_FEEDBACK", default="5/hour")
REST_FRAMEWORK["DEFAULT_THROTTLE_RATES"]["survey"] = env("THROTTLE_SURVEY", default="30/hour")
REST_FRAMEWORK["DEFAULT_THROTTLE_RATES"]["returns"] = env("THROTTLE_RETURNS", default="10/hour")
RETURN_MAX_PHOTOS = env.int("RETURN_MAX_PHOTOS", default=5)
RETURN_PHOTO_MAX_MB = env.int("RETURN_PHOTO_MAX_MB", default=5)
BUYER_PHOTOS_MAX_PER_PRODUCT = env.int("BUYER_PHOTOS_MAX_PER_PRODUCT", default=4)
BUYER_PHOTO_MAX_MB = env.int("BUYER_PHOTO_MAX_MB", default=10)
COMMUNITY_AUTO_APPROVE = env.bool("COMMUNITY_AUTO_APPROVE", default=False)

AMAZING_OFFERS_LIMIT = env.int("AMAZING_OFFERS_LIMIT", default=20)
BEST_SELLERS_LIMIT = env.int("BEST_SELLERS_LIMIT", default=12)

FRONTEND_URL = env("FRONTEND_URL", default="http://localhost:3000")
BACKEND_PUBLIC_URL = env("BACKEND_PUBLIC_URL", default="http://localhost:8000")
ORDER_PENDING_EXPIRE_MINUTES = env.int("ORDER_PENDING_EXPIRE_MINUTES", default=10)
PAYMENTS_ALLOW_FAKE = env.bool("PAYMENTS_ALLOW_FAKE", default=False)
EXTERNAL_HTTP_TIMEOUT = env.float("EXTERNAL_HTTP_TIMEOUT", default=10.0)
SALAMPAY_API_URL = env("SALAMPAY_API_URL", default="https://salam-pay-api.basalam.com")
DIGIPAY_API_URL = env("DIGIPAY_API_URL", default="https://api.mydigipay.com/digipay/api")
DIGIPAY_USERNAME = env("DIGIPAY_USERNAME", default="")
DIGIPAY_PASSWORD = env("DIGIPAY_PASSWORD", default="")
DIGIPAY_CLIENT_ID = env("DIGIPAY_CLIENT_ID", default="")
DIGIPAY_CLIENT_SECRET = env("DIGIPAY_CLIENT_SECRET", default="")
POSTEX_API_URL = env("POSTEX_API_URL", default="https://api.postex.ir")
POSTEX_API_KEY = env("POSTEX_API_KEY", default="")
POSTEX_WEBHOOK_TOKEN = env("POSTEX_WEBHOOK_TOKEN", default="")

CELERY_BEAT_SCHEDULE = {
    "expire-pending-orders": {"task": "celery_tasks.orders.expire_pending_orders", "schedule": 600.0},
    "sync-pending-payments": {"task": "celery_tasks.payments.sync_pending_payments", "schedule": 300.0},
    "sync-pending-refunds": {"task": "celery_tasks.payments.sync_pending_refunds", "schedule": 600.0},
    "sync-postex-parcels": {"task": "celery_tasks.shipping.sync_parcels", "schedule": 1800.0},
    "enforce-torob-hold": {"task": "celery_tasks.marketplace.enforce_torob_hold", "schedule": 900.0},
    "prune-notifications": {"task": "celery_tasks.notifications.prune_notifications", "schedule": 86400.0},
    "flush-expired-tokens": {"task": "celery_tasks.accounts.flush_expired_tokens", "schedule": 86400.0},
    "prune-admin-actions": {"task": "celery_tasks.auditlog.prune_admin_actions", "schedule": 86400.0},
}

TICKET_MAX_OPEN_PER_USER = env.int("TICKET_MAX_OPEN_PER_USER", default=5)
TICKET_REOPEN_DAYS = env.int("TICKET_REOPEN_DAYS", default=7)
TICKET_ATTACHMENT_MAX_MB = env.int("TICKET_ATTACHMENT_MAX_MB", default=5)
TICKET_MAX_ATTACHMENTS = env.int("TICKET_MAX_ATTACHMENTS", default=3)

ARTICLE_SOURCE_MAX_KB = env.int("ARTICLE_SOURCE_MAX_KB", default=200)
ARTICLE_MAX_NODES = env.int("ARTICLE_MAX_NODES", default=5000)
ARTICLE_MAX_DEPTH = env.int("ARTICLE_MAX_DEPTH", default=20)

LOW_STOCK_THRESHOLD = env.int("LOW_STOCK_THRESHOLD", default=1)
REPORT_MAX_RANGE_DAYS = env.int("REPORT_MAX_RANGE_DAYS", default=800)

MARKETPLACE_FEED_MAX_PAGE_SIZE = env.int("MARKETPLACE_FEED_MAX_PAGE_SIZE", default=500)
MARKETPLACE_PUSH_DEBOUNCE_SECONDS = env.int("MARKETPLACE_PUSH_DEBOUNCE_SECONDS", default=30)

TRUST_PROXY_HEADERS = env.bool("TRUST_PROXY_HEADERS", default=False)
ADMIN_LOGIN_MAX_FAILURES = env.int("ADMIN_LOGIN_MAX_FAILURES", default=5)
ADMIN_LOGIN_LOCK_SECONDS = env.int("ADMIN_LOGIN_LOCK_SECONDS", default=900)
AUDIT_LOG_RETENTION_DAYS = env.int("AUDIT_LOG_RETENTION_DAYS", default=365)
PRIVATE_MEDIA_ROOT = Path(env("PRIVATE_MEDIA_ROOT", default=str(BASE_DIR / "private_media")))

# Test-only login mode: no SMS is sent and OTP_FAKE_CODE is accepted. NEVER enable on a real, public deployment.
OTP_FAKE_MODE = env.bool("OTP_FAKE_MODE", default=False)
OTP_FAKE_CODE = env("OTP_FAKE_CODE", default="12345")

LOG_LEVEL = env("LOG_LEVEL", default="INFO")
LOGGING = {
    "version": 1,
    "disable_existing_loggers": False,
    "filters": {"redact": {"()": "apps.common.log_redaction.RedactSecretsFilter"}},
    "formatters": {"plain": {"format": "%(asctime)s %(levelname)s %(name)s %(message)s"}},
    "handlers": {"console": {"class": "logging.StreamHandler", "formatter": "plain", "filters": ["redact"]}},
    "root": {"handlers": ["console"], "level": LOG_LEVEL},
}
