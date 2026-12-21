# راهنمای استقرار و اجرا

## ۱. معماری سرویس‌ها

```
اینترنت ─▶ nginx ─┬─ /api/*, /static, /media ─▶ backend (gunicorn)
                  └─ همه‌ی مسیرهای دیگر ─────▶ frontend (Next.js standalone)
backend ─▶ postgres · redis        celery-worker / celery-beat ─▶ redis · postgres
```

فایل‌ها: `infra/docker-compose.yml`، `infra/nginx/nginx.conf`، `infra/*.env.example`، `backend/Dockerfile.prod`، `frontend/Dockerfile`.
پوشه‌ی `private` (پیوست تیکت‌ها) فقط به backend وصل است و **هیچ‌وقت** به nginx داده نمی‌شود.

## ۲. اجرای سریع روی کامپیوتر خودتان (Docker)

```bash
cd infra
cp .env.example .env
cp backend.env.example backend.env
cp postgres.env.example postgres.env
```

مقادیر نمونه‌ی اجرای محلی:

`infra/.env`
```
NEXT_PUBLIC_SITE_URL=http://localhost:8080
NEXT_PUBLIC_SITE_NAME=هوم‌پلاس
NEXT_PUBLIC_API_URL=http://localhost:8080/api
NEXT_PUBLIC_MEDIA_URL=http://localhost:8080
NGINX_HTTP_PORT=8080
NGINX_HTTPS_PORT=8443
```

`infra/backend.env` (علاوه بر نمونه): `DJANGO_ALLOWED_HOSTS=localhost,127.0.0.1,backend`، `CORS_ALLOWED_ORIGINS=http://localhost:8080`، `CSRF_TRUSTED_ORIGINS=http://localhost:8080`، `FRONTEND_URL=http://localhost:8080`، `BACKEND_PUBLIC_URL=http://localhost:8080`، `PAYMENTS_ALLOW_FAKE=true`، `DJANGO_SEED_ON_START=true`، `SEED_SUPERUSER_USERNAME=javad`، `SEED_SUPERUSER_PASSWORD=1234`، و یک `DJANGO_SECRET_KEY` بلند:

```bash
python3 -c "import secrets;print(secrets.token_urlsafe(64))"
```

بعد:

```bash
docker compose up -d --build
docker compose exec backend python manage.py seed_defaults    # قالب پیامک، ارسال، دپارتمان‌ها
docker compose exec backend python manage.py seed_demo        # (اختیاری) داده‌ی نمونه
```

آدرس‌ها: فروشگاه `http://localhost:8080`، پنل `http://localhost:8080/admin`.

## ۳. استقرار روی سرور

1. **پیش‌نیاز:** Docker و Docker Compose، دامنه که به سرور اشاره کند.
2. کد را روی سرور بگذارید و فایل‌های env را بسازید. مقادیر **حتماً** این‌ها باشند:
   - `DJANGO_SECRET_KEY` بلند و تصادفی؛ `POSTGRES_PASSWORD` قوی (و همان در `DATABASE_URL`).
   - `DJANGO_ALLOWED_HOSTS=دامنه`، `CORS_ALLOWED_ORIGINS` و `CSRF_TRUSTED_ORIGINS=https://دامنه`.
   - `FRONTEND_URL` و `BACKEND_PUBLIC_URL` و `NEXT_PUBLIC_*` با `https://دامنه`.
   - `SECURE_SSL_REDIRECT=true` بعد از آماده‌شدن HTTPS؛ `TRUST_PROXY_HEADERS=true`.
   - `PAYMENTS_ALLOW_FAKE=false`، `DJANGO_SEED_ON_START=true` فقط برای بار اول با رمز قوی، سپس `false`.
3. **HTTPS:** گواهی را در `infra/nginx/certs` بگذارید (یا TLS را روی load balancer تمام کنید)، یک server block برای ۴۴۳ به `nginx.conf` اضافه کنید، سرتیتر HSTS (کامنت‌شده در فایل) را فعال کنید و پورت ۸۰ را به HTTPS redirect کنید.
4. `docker compose up -d --build` و سپس `seed_defaults`.
5. وارد `/admin` شوید و از «تنظیمات» درگاه پرداخت، پیامک و روش ارسال واقعی را تنظیم و درگاه آزمایشی را غیرفعال کنید.

## ۴. چک‌لیست قبل از انتشار

- [ ] **`OTP_FAKE_MODE=false`** (حالت آزمایشی ورود که هر کسی را با کد ثابت وارد می‌کند؛ با `manage.py check --deploy` هشدار می‌دهد).
- [ ] رمز سوپریوزر قوی است (نه `1234`).
- [ ] `PAYMENTS_ALLOW_FAKE=false` و درگاه واقعی با مرچنت‌کد ثبت و یک تراکنش آزمایشی موفق شد.
- [ ] ارائه‌دهنده‌ی پیامک واقعی تنظیم و «ارسال آزمایشی» موفق بود.
- [ ] هزینه‌ی ارسال: روش پیش‌فرض و مبدأ تنظیم شده‌اند.
- [ ] HTTPS و HSTS فعال؛ `SECURE_SSL_REDIRECT=true`.
- [ ] مشخصات فید هر مارکت‌پلیس با مستندات رسمی‌اش تطبیق داده شد.
- [ ] پشتیبان‌گیری از PostgreSQL و volumeهای `media` و `private` برنامه‌ریزی شده است.
- [ ] مقدار `LOW_STOCK_THRESHOLD`، SLAهای دپارتمان‌ها و متن قالب‌های پیامک بازبینی شد.

## ۵. پشتیبان‌گیری و بازیابی

```bash
# پایگاه داده
docker compose exec -T postgres pg_dump -U $POSTGRES_USER $POSTGRES_DB | gzip > backup-$(date +%F).sql.gz
# بازیابی
gunzip -c backup-YYYY-MM-DD.sql.gz | docker compose exec -T postgres psql -U $POSTGRES_USER $POSTGRES_DB
# فایل‌ها
docker run --rm -v homeplus_media:/m -v homeplus_private:/p -v "$PWD":/b alpine tar czf /b/files-$(date +%F).tgz /m /p
```

## ۶. به‌روزرسانی

```bash
git pull
docker compose up -d --build        # migrate و collectstatic در entrypoint اجرا می‌شود
```

## ۷. بررسی سلامت و عیب‌یابی

- سلامت API: `curl https://دامنه/api/health/` ← `{"success": true, ...}`.
- لاگ‌ها: `docker compose logs -f backend celery-worker frontend nginx`.
- پیامک نمی‌رسد: «تنظیمات ← گزارش پیامک‌ها» را ببینید.
- پرداخت برنمی‌گردد: `BACKEND_PUBLIC_URL` باید از اینترنت قابل‌دسترس باشد (callback درگاه به آن می‌آید).
- فرانت‌اند هنگام اجرا خطای env می‌دهد: متغیرهای سرور (`API_INTERNAL_URL` و ...) در بخش `environment` سرویس `frontend` تعریف شده‌اند.
- محدودیت ورود ادمین: قفل ۱۵ دقیقه‌ای خودکار برداشته می‌شود (یا کش Redis را پاک کنید).
- `docker compose` روی Postgres: دیتابیس با `pg_isready` سالم می‌شود و بقیه‌ی سرویس‌ها منتظر می‌مانند.

## ۸. اجرای توسعه بدون Docker

```bash
# بک‌اند
cd backend && python -m venv .venv && . .venv/bin/activate
pip install -r requirements-dev.txt
cp .env.example .env            # SQLite و cache محلی در حالت dev
python manage.py migrate && python manage.py seed_superuser && python manage.py seed_defaults && python manage.py seed_demo
python manage.py runserver 8000

# فرانت‌اند (ترمینال دوم)
cd frontend && npm ci && cp .env.example .env.local   # API_INTERNAL_URL را http://localhost:8000/api بگذارید
npm run dev
```

## ۹. تست دودی (smoke test) روی سیستم در حال اجرا

```bash
backend/.venv/bin/python scripts/smoke_test.py --front http://localhost:3100 --api http://localhost:8000/api   # اجرای بدون Docker
backend/.venv/bin/python scripts/smoke_test.py --front http://localhost:8080 --api http://localhost:8080/api   # پشته‌ی Docker
```

۴۸ بررسی انتها‌به‌انتها: صفحه‌ها، CSP، ورود OTP، سبد، checkout، پرداخت با درگاه آزمایشی، تیکت، گزارش‌ها، فید مارکت‌پلیس و مقاله‌ی JSX. فقط روی نمونه‌ی توسعه/آزمایشی اجرا کنید (داده می‌سازد).

> نکته: اگر Docker Desktop بالا نمی‌آید، فضای دیسک را بررسی کنید؛ Docker با دیسک تقریباً پر (کمتر از چند گیگابایت) اجرا نمی‌شود.

## ۱۰. ورود آزمایشی (بدون پیامک)

برای تست جریان ورود بدون ارسال پیامک: `OTP_FAKE_MODE=true` و (اختیاری) `OTP_FAKE_CODE=12345` در `backend.env`. با زدن «دریافت کد»، پیامکی ارسال نمی‌شود، کد آزمایشی در صفحه نمایش داده و خودکار وارد می‌شود و با Enter ورود کامل می‌شود. **هرگز روی سایت واقعی روشن نگذارید.**

## ۱۱. تست در مرورگر واقعی

`scripts/browser_test.mjs` با Chrome (و `puppeteer-core`) صفحه‌ها را واقعاً اجرا می‌کند: ورود با Enter، سبد، صفحه‌ی محصولات و نبود خطای CSP.

## گوگل آنالیتیکس و سرچ کنسول

دو متغیر عمومی (غیرمحرمانه) در `infra/public-build.env` تنظیم می‌شوند و هنگام ساخت ایمیج فرانت‌اند در آن قرار می‌گیرند. خالی بودنشان یعنی غیرفعال.

- `NEXT_PUBLIC_GA_MEASUREMENT_ID`: شناسه‌ی اندازه‌گیری GA4 به شکل `G-XXXXXXXXXX`. فقط در حالت production بارگذاری می‌شود.
- `NEXT_PUBLIC_GSC_VERIFICATION`: مقدار `content` متای `google-site-verification` در روش «HTML tag» سرچ کنسول.

رویدادهای ثبت‌شده (عددها مبلغ تومانی‌اند ولی چون property در GA ارز تومان (IRT) را پشتیبانی نمی‌کند، با برچسب `USD` ارسال می‌شوند؛ در گزارش‌ها عدد ۵٬۰۰۰٬۰۰۰ یعنی پنج میلیون تومان، نه دلار): `page_view`، `view_item`، `add_to_cart`، `begin_checkout` و `purchase` (فقط برای سفارش پرداخت‌شده و یک‌بار در هر نشست مرورگر). صفحه‌های ادمین، ورود، پروفایل، سفارش‌ها، تیکت‌ها، پرداخت و تسویه هرگز ردیابی نمی‌شوند.
