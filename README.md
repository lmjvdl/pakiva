# هوم‌پلاس (HomePlus) — فروشگاه آنلاین لوازم خانگی و لوازم جانبی دیجیتال

فروشگاه فارسی، RTL و mobile-first با ساختار شبیه دیجی‌کالا.
Django + DRF + PostgreSQL + Redis + Celery در بک‌اند، Next.js + TypeScript + Tailwind در فرانت‌اند، و پنل مدیریت کامل با گزارش‌های فروش و سود.

## مستندات

| سند | موضوع |
|---|---|
| [docs/backend.md](docs/backend.md) | معماری و API بک‌اند |
| [docs/frontend.md](docs/frontend.md) | معماری فرانت‌اند، تم و رنگ، SEO، امنیت |
| [docs/admin-guide.md](docs/admin-guide.md) | راهنمای کار با پنل مدیریت |
| [docs/deployment.md](docs/deployment.md) | اجرا، استقرار، پشتیبان‌گیری |
| [docs/PHASES.md](docs/PHASES.md) | فازبندی و وضعیت پروژه |
| [CLAUDE.md](CLAUDE.md) | قواعد ثابت توسعه |

## ساختار مخزن

```
backend/   Django API          frontend/  Next.js
infra/     docker-compose، nginx، نمونه‌ی env        docs/  مستندات
```

## اجرا

```bash
cd infra && cp .env.example .env && cp backend.env.example backend.env && cp postgres.env.example postgres.env
# مقادیر را طبق docs/deployment.md تنظیم کنید
docker compose up -d --build
docker compose exec backend python manage.py seed_defaults
```

## تست و بیلد

```bash
cd backend  && pytest -q                       # ۱۷۲ تست (SQLite؛ با TEST_DATABASE_URL روی PostgreSQL)
cd frontend && npm run lint && npm run typecheck && npm test && npm run build   # ۴۸ تست
```

## امنیت

پیش از استقرار، رمز سوپریوزر نمونه را عوض کنید، `PAYMENTS_ALLOW_FAKE=false` بگذارید و چک‌لیست `docs/deployment.md` را کامل کنید.
