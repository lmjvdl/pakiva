# مستندات بک‌اند هوم‌پلاس

بک‌اند هوم‌پلاس یک API مبتنی بر **Django 6 + Django REST Framework** است که با **PostgreSQL**، **Redis** و **Celery** کار می‌کند. همه‌ی کد، کامنت‌ها و docstringها انگلیسی‌اند؛ پیام‌های کاربر فارسی هستند و **فقط از بک‌اند** می‌آیند.

## ۱. اصول طراحی

- **لایه‌بندی:** `views` (نازک) ← `services` (نوشتن و منطق کسب‌وکار) ← `selectors` (خواندن و queryها) ← `models`. منطق در view یا serializer نیست.
- **پاسخ یکدست:** هر پاسخ JSON به شکل `{ "success", "message", "data", "errors" }` است. فرانت‌اند فقط `message` را در toast نشان می‌دهد.
- **پول:** همه‌ی مبلغ‌ها عدد صحیح و به **تومان** (`BigIntegerField`) هستند.
- **قیمت خرید (فاکتور) محرمانه است:** فقط در serializerهای ادمین و گزارش‌ها وجود دارد؛ در هیچ پاسخ عمومی، فید یا سبد نیست (تست دارد).
- **تنظیمات از env:** همه‌ی مقادیر استقرار از متغیرهای محیطی خوانده می‌شوند (`config/settings/base.py`).

## ۲. ساختار پوشه‌ها

```
backend/
├── apps/
│   ├── accounts/      کاربر، OTP، آدرس‌ها، ورود ادمین
│   ├── rbac/          نقش‌ها و اتصال به کاربر
│   ├── permissions/   مدل Permission و همگام‌سازی codenameها
│   ├── common/        envelope، pagination، پیام‌ها، middleware، storage
│   ├── utils/         تاریخ شمسی و توابع کمکی
│   ├── brands/        برندها
│   ├── catalog/       دسته‌بندی (درخت)، محصول، ویژگی‌ها، فیلترها
│   ├── cart/          سبد خرید (کاربر و مهمان)
│   ├── orders/        سفارش، checkout، وضعیت‌ها
│   ├── payments/      درگاه‌ها (زرین‌پال، زیبال، آزمایشی)
│   ├── shipping/      روش‌های ارسال و محاسبه‌ی هزینه
│   ├── sms/           ارائه‌دهنده‌ها، قالب‌ها، لاگ
│   ├── tickets/       تیکت پشتیبانی
│   ├── articles/      مقالات سئو (JSX محدود)
│   ├── banners/       بنرهای صفحه‌ی اصلی
│   ├── reports/       گزارش‌ها
│   └── marketplace/   فید ترب/اسنپ/... و وب‌هوک
├── celery_tasks/      taskها (پیامک، انقضای سفارش، push مارکت‌پلیس)
├── config/            settings (base/dev/stage/prod/test)، urls، celery، wsgi/asgi
├── Dockerfile / Dockerfile.stage / Dockerfile.prod
└── entrypoint.sh      migrate + collectstatic + (اختیاری) seed
```

هر app فقط پوشه‌هایی دارد که واقعاً محتوا دارند (مثلاً `models/ selectors/ serializers/ services/ views/ tests/ urls.py codenames.py`)؛ `signals/`، `managers/`، `validators/`، `filters/`، `management/commands/` فقط وقتی وجود دارند که چیزی داخلشان باشد و هیچ پوشه‌ی خالی و بی‌محتوا ساخته نمی‌شود.

## ۳. احراز هویت و دسترسی

| بخش | روش |
|---|---|
| مشتری | ورود با **OTP موبایل** (`/api/accounts/otp/request|verify/`)، توکن JWT (۱۵ دقیقه) + refresh چرخشی |
| ادمین | `POST /api/admin/auth/login/` با نام‌کاربری/رمز؛ **فقط سوپریوزر**؛ بعد از ۵ تلاش ناموفق برای هر جفت IP+نام‌کاربری، ۱۵ دقیقه قفل |
| دسترسی | هر app فایل `codenames.py` دارد؛ بعد از `migrate` به‌صورت خودکار در جدول `Permission` ثبت می‌شود. نقش‌ها (`Role`) مجموعه‌ای از codenameها هستند. سوپریوزر همه‌چیز را دارد. نقش‌های آماده‌ی `seller` و `shop-owner` در `rbac/services/default_roles.py` تعریف و بعد از `migrate` فقط اگر وجود نداشته باشند ساخته می‌شوند. رویدادهای زنده (`common/realtime.py`: `EVENT_PERMISSIONS`)، شمارنده‌ها، فید اعلان‌ها و گزارش کلی داشبورد هم بر اساس دسترسی کاربر فیلتر می‌شوند؛ رویداد جدید باید در همین نگاشت ثبت شود. |

OTP: کد ۵ رقمی، hash شده در cache، TTL ۱۲۰ ثانیه، فاصله‌ی ۶۰ ثانیه بین دو درخواست، حداکثر ۵ درخواست در ساعت و ۵ تلاش تأیید (همه از env).

## ۴. کاتالوگ و فروشگاه

- **دسته‌بندی:** درخت با عمق نامحدود (`parent` + `path` ذخیره‌شده)؛ جابه‌جایی دسته مسیر فرزندان را به‌روز می‌کند و حلقه رد می‌شود. درخت عمومی cache می‌شود و با هر تغییر دسته تازه می‌شود.
- **محصول:** برند (کلید خارجی `PROTECT`)، دسته، قیمت، **درصد تخفیف با بازه‌ی زمانی**، `cost_price` (محرمانه)، هزینه‌ی بیمه، وزن، موجودی، `sold_count`.
- **ویژگی‌های دینامیک:** متن/عدد/بله‌خیر/انتخابی؛ برای هر ویژگی می‌توان دسته‌های مرتبط تعیین کرد.
- **فیلتر و جستجو** (`GET /api/catalog/products/`):
  `category` (با زیرمجموعه‌ها)، `brand=a,b`، `min_price/max_price` (روی قیمت نهایی بعد از تخفیف)، `in_stock`، `has_discount`، `attr.<slug>=a,b`، `attr.<slug>.min/.max`، `search` (نرمال‌سازی ی/ک و ارقام)، `ordering`، `page/page_size`. مسیرهای `amazing/` (شگفت‌انگیز)، `best-sellers/` و `/api/catalog/facets/` (فیلترهای در دسترس).
- **سبد:** سرور برای کاربر لاگین‌شده؛ مهمان در مرورگر نگه‌داری می‌شود و با `guest-preview/` قیمت می‌گیرد و بعد از ورود با `merge/` ادغام می‌شود.
- **Checkout:** `quote` (هزینه‌ی ارسال برای آدرس) ← `checkout` (ساخت سفارش، رزرو موجودی، شروع پرداخت). سفارش snapshot قیمت، آدرس و **قیمت خرید** را نگه می‌دارد. پرداخت ناموفق/منقضی (پیش‌فرض ۳۰ دقیقه، Celery beat) موجودی را برمی‌گرداند. callback درگاه idempotent است.

## ۴.۱ انبار (`apps/inventory`)

- **منبع حقیقت:** `Product.stock` و `ProductVariant.stock` همان موجودی قابل فروش هستند و فروشگاه، سبد، سفارش و گزارش‌ها از همین‌ها می‌خوانند. **هیچ کدی** بیرون از `apps/inventory/services/stock.py` حق تغییر این اعداد را ندارد. قیمت رنگ: `ProductVariant.price_delta` (تومان، می‌تواند منفی باشد) به `Product.price` اضافه می‌شود و `ProductVariant.cost_delta` (فقط ادمین) همین کار را برای بهای خرید می‌کند و `variant_cost()` آن را برای checkout، فروش حضوری و ارزش انبار می‌دهد؛ رسید خرید تفاوت رنگ را پیش از میانگین‌گیری کم می‌کند. `variant_prices()` در `catalog/selectors/products.py` قیمت اصلی و نهایی (با تخفیف فعال) را برای سبد، checkout، فروش حضوری و API عمومی محاسبه می‌کند.
- **تنوع محصول:** هر `ProductVariant` یک واحد قابل فروش است: `option_name` (تنوع)، `color` یا هر دو؛ دست‌کم یکی لازم است و ترکیبشان در هر محصول یکتاست. عنوان تنوع در `Product.option_title` است و نام نمایشی همه‌جا از `variant_label` می‌آید. `sync_variants` ردیف موجود را اول با کلید (تنوع، رنگ) و بعد با `id` پیدا می‌کند تا موجودی و سابقه‌اش حفظ شود؛ تغییر شکل جداسازی با حرکت `reclassify` ثبت می‌شود که جمع آن صفر است و سند حسابداری ندارد. گزارش `reports/variants/` فروش هر تنوع را می‌دهد.
- **دفتر حرکات:** هر تغییر یک `StockMovement` فقط‌افزودنی می‌سازد (نوع، تعداد تغییر، موجودی پس از آن، مرجع، کاربر). همیشه `stock == مجموع حرکات`. ذخیره‌ی دوباره‌ی یک حرکت `ValueError` می‌دهد. عنوان و کد کالا و نام رنگ در حرکت کپی می‌شود تا با حذف کالا تاریخچه خوانا بماند.
- **سرویس:** `change_stock(product_id, variant_id, delta, kind, ...)` و `set_stock(...)`. داخل تراکنش و با `select_for_update` (اول قفل محصول، بعد رنگ)، موجودی هرگز منفی نمی‌شود و جهت هر نوع حرکت اعتبارسنجی می‌شود (مثلاً «ضایعات» فقط کاهش). محصول چندرنگ باید با رنگ آدرس‌دهی شود و موجودی کل آن مجموع رنگ‌هاست.
- **فروش حضوری:** نوع حرکت `in_store_sale` (فقط کاهشی) از همان `stock/adjust/` ثبت می‌شود؛ برگرداندن آن با یک تعدیل مثبت انجام می‌شود تا هر دو در تاریخچه بمانند. این فروش‌ها در گزارش‌های فروش و سود (که از سفارش‌های سایت ساخته می‌شوند) نمی‌آیند.
- **اتصال:** ایجاد سفارش (`order_reserve`)، لغو/انقضا/خطای پرداخت (`order_release`)، فرم محصول و رنگ‌ها (`initial` / `manual_edit`؛ موجودی دیگر همراه فیلدهای دیگر ذخیره نمی‌شود تا فرم قدیمی تعداد فروخته‌شده را بازنویسی نکند) و دستور `seed_demo`.
- **مهاجرت داده:** `inventory/0002_opening_balances` موجودی فعلی هر کالا را به‌صورت حرکت «موجودی اولیه» ثبت می‌کند.
- **خرید:** `Supplier`، `StockReceipt` (پیش‌نویس ← تأییدشده) و `StockReceiptLine`. تأیید رسید حرکت `receipt` با `unit_cost` می‌سازد و `Product.cost_price` را با میانگین موزون (`weighted_average_cost`) به‌روز می‌کند.
- **انبارگردانی:** `Stocktake` و `StocktakeLine`؛ `expected` هنگام ساخت ثابت می‌شود و اعمال، `counted - expected` را (نه عدد مطلق) روی موجودی لحظه‌ای ثبت می‌کند و هرگز زیر صفر نمی‌رود.
- **بازبینی همخوانی:** `services/audit.py` اختلاف شمارنده و دفتر را پیدا می‌کند و با یک حرکت `reconciliation` دفتر را با شمارنده یکی می‌کند (شمارنده دست نمی‌خورد، چون همان چیزی است که فروخته شده).
- **هشدار:** وقتی موجودی کل از بالای حد سفارش به حد یا پایین‌تر برسد، رویداد لحظه‌ای `low_stock` منتشر می‌شود. حد سفارش هر محصول `Product.reorder_level` است و صفر یعنی `LOW_STOCK_THRESHOLD`. شمارنده‌ی `low_stock` داشبورد و گزارش موجودی هم همین حد را رعایت می‌کنند.
- **API ادمین** (`/api/admin/inventory/`): `stock/` (فهرست، `overview/`، `adjust/`، `reorder-level/`، `audit/`، `audit/fix/`)، `movements/`، `suppliers/`، `receipts/` (+ `confirm/`)، `stocktakes/` (+ `counts/`، `apply/`، `cancel/`). همچنین `in-store-sales/` (فهرست، ثبت، `undo/`)؛ `PATCH stocktakes/{id}/` عنوان و توضیح را ویرایش می‌کند. فروش حضوری در مدل `InStoreSale` (اسنپ‌شات قیمت و بهای تمام‌شده) ذخیره می‌شود و `reports/selectors/sales.py` آن را با `OrderItem` ادغام می‌کند؛ برگشت آن حرکت `in_store_sale_undo` است.
- **دسترسی‌ها:** `inventory.stock.view`، `inventory.stock.manage`، `inventory.purchase.manage`. قیمت خرید در پاسخ‌ها فقط با `catalog.product.cost` (یا سوپریوزر) دیده می‌شود و هرگز در API عمومی نیست.

## ۵. پرداخت، ارسال، پیامک

- **درگاه‌ها** (قابل تنظیم از پنل): زرین‌پال و زیبال (طبق مستندات، با mock تست شده‌اند) و درگاه آزمایشی که فقط با `PAYMENTS_ALLOW_FAKE=true` فعال است. مرچنت‌کد فقط نوشتنی است.
- **ارسال:** نرخ ثابت/وزنی (پایه + هر کیلو + آستانه‌ی ارسال رایگان) یا آداپتور وب‌سرویس JSON (آدرس، توکن، هزینه‌ی جایگزین هنگام خطا). نگاشت دقیق API اداره‌ی پست پس از دریافت مستندات قرارداد اضافه می‌شود.
- **پیامک:** ارائه‌دهنده‌ها (کنسول، کاوه‌نگار، ملی‌پیامک)، قالب‌ها با `{placeholder}` و لاگ ارسال؛ ارسال از طریق Celery.

## ۶. تیکت

دپارتمان با SLA، وضعیت‌ها (باز، پاسخ داده شد، پاسخ مشتری، بسته)، اولویت، ارجاع، یادداشت داخلی (برای مشتری نامرئی)، امتیاز، بازگشایی تا ۷ روز، سقف تیکت باز. **پیوست‌ها خصوصی‌اند**: خارج از `MEDIA_ROOT` ذخیره می‌شوند و فقط با دانلود احرازشده می‌رسند؛ نوع فایل با هدر واقعی (magic bytes) کنترل می‌شود.

## ۷. مقالات (JSX امن)

ادمین فایل `.jsx/.tsx` آپلود می‌کند. بک‌اند با یک parser اختصاصی فقط زیرمجموعه‌ی مجاز را می‌پذیرد و به **درخت JSON** تبدیل می‌کند؛ کد هرگز اجرا نمی‌شود. مجاز: `h2–h4 p ul ol li a img table blockquote code pre ...` و کامپوننت‌های `Callout`، `ProductCard slug="..."`، `FaqItem question="..."`. رد می‌شود: `script`، `iframe`، `h1`، `import`، `style`، همه‌ی `on*`، آدرس‌های `javascript:`/`data:`، هر عبارت جاوااسکریپت. خطا با شماره‌ی خط فارسی برمی‌گردد.

## ۸. گزارش‌ها

`/api/admin/reports/<نام>/` با پارامترهای `start/end` (میلادی) یا `start_j/end_j` (شمسی `1403-01-15`) و `granularity=day|week|month|year` (ماه/سال شمسی). خروجی CSV با `?export=csv` (سازگار با اکسل فارسی و ضد formula-injection).
**سود ناخالص = فروش کالا − قیمت فاکتور خرید**؛ بیمه و ارسال جزو سود نیستند. گزارش‌های دارای بهای خرید به مجوز `reports.profit.view` وابسته‌اند.
گزارش‌ها: `overview sales products categories brands discounts customers inventory payments orders tickets`.

## ۹. مارکت‌پلیس‌ها

برای هر مارکت‌پلیس یک فید با توکن: `GET /api/marketplace/feed/<slug>/?format=json|xml|csv&page=&page_size=` (هدر `X-Feed-Token` یا `Authorization: Bearer` یا `?token=`). تنظیمات: واحد قیمت، درصد تعدیل، حداقل موجودی، دسته‌ها، UTM، وب‌هوک امضاشده (HMAC). نام فیلدها شبیه فرمت ترب است ولی با مستندات رسمی تأیید نشده؛ قبل از معرفی باید با مشخصات رسمی هر مارکت‌پلیس تطبیق داده شود.

## ۱۰. امنیت

DRF throttling، CORS allowlist، هدرهای امنیتی (CSP محدود برای API، `Permissions-Policy`، `no-store` برای مسیرهای خصوصی)، `RealIpMiddleware` (فقط با `TRUST_PROXY_HEADERS=true`)، HSTS و کوکی امن در `prod`، کلیدها/توکن‌های ادمین فقط نوشتنی، آپلود با اعتبارسنجی.

## ۱۱. متغیرهای محیطی مهم

| متغیر | توضیح |
|---|---|
| `DJANGO_SETTINGS_MODULE` | `config.settings.prod` / `stage` / `dev` |
| `DJANGO_SECRET_KEY` | کلید بلند تصادفی (الزامی) |
| `DJANGO_ALLOWED_HOSTS` | هاست‌های مجاز |
| `DATABASE_URL` | آدرس PostgreSQL |
| `REDIS_URL` / `CELERY_BROKER_URL` | Redis |
| `CORS_ALLOWED_ORIGINS` / `CSRF_TRUSTED_ORIGINS` | مبدأهای مجاز |
| `FRONTEND_URL` / `BACKEND_PUBLIC_URL` | آدرس‌های عمومی (بازگشت درگاه، لینک فید) |
| `TRUST_PROXY_HEADERS` | پشت nginx: `true` |
| `PAYMENTS_ALLOW_FAKE` | درگاه آزمایشی (فقط توسعه) |
| `SEED_SUPERUSER_USERNAME/PASSWORD` + `DJANGO_SEED_ON_START` | ساخت سوپریوزر اولیه |
| `OTP_*`, `THROTTLE_*`, `JWT_*`, `TICKET_*`, `ARTICLE_*`, `REPORT_*`, `LOW_STOCK_THRESHOLD`, `ADMIN_LOGIN_*` | حدها و زمان‌ها |

فهرست کامل با مقدار نمونه: `backend/.env.example`.

## ۱۲. دستورها

```bash
python manage.py migrate
python manage.py seed_superuser     # از SEED_SUPERUSER_* می‌خواند
python manage.py seed_defaults      # قالب پیامک، ارسال پیش‌فرض، دپارتمان‌ها
python manage.py create_staff <username> --role seller|shop-owner --first-name ... --last-name ...  # حساب مدیر بدون رمز
python manage.py changepassword <username>  # تعیین رمز همان حساب
python manage.py seed_demo          # داده‌ی نمونه (فقط توسعه)
```

## ۱۳. تست

```bash
cd backend && python -m venv .venv && . .venv/bin/activate
pip install -r requirements-dev.txt
pytest -q                                   # SQLite (سریع)
TEST_DATABASE_URL=postgres://user:pw@localhost:5432/db pytest -q   # PostgreSQL واقعی
```

۱۷۲ تست شامل مدل، سرویس، API، دسترسی، امنیت (قیمت خرید، قفل ورود، پیوست خصوصی)، parser مقالات، گزارش‌ها، فید مارکت‌پلیس و تعداد queryها. روی PostgreSQL ۱۸ هم گذرانده شده‌اند.
