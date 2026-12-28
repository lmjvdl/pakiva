# مستندات فرانت‌اند هوم‌پلاس

فرانت‌اند با **Next.js 16 (App Router) + React 19 + TypeScript (strict) + Tailwind CSS 4** ساخته شده است. همه‌ی صفحه‌ها فارسی و RTL و mobile-first هستند. استفاده از `any` در ESLint خطاست و TypeScript با `strict` و `noUncheckedIndexedAccess` کار می‌کند.

## ۱. ساختار پوشه‌ها (feature-sliced)

```
frontend/src/
├── app/                  فقط مسیرها (route)
│   ├── (shop)/           فروشگاه: خانه، دسته، برند، محصول، سبد، checkout، تیکت، مقالات، پروفایل
│   ├── admin/            پنل مدیریت (login + (panel))
│   ├── session/          route handler ورود/خروج مشتری (کوکی httpOnly)
│   ├── admin-session/    ورود/خروج ادمین
│   ├── bff/              پروکسی احرازشده‌ی مشتری به API
│   ├── bff-admin/        پروکسی احرازشده‌ی ادمین به API ادمین
│   └── sitemap.ts / robots.ts / not-found.tsx
├── features/             هر feature: components، api، schemas، lib
│   ├── catalog  cart  checkout  orders  tickets  articles  auth  home  layout  admin
├── components/           ui/ (Button، Slider، Sheet، Price ...) و layout/
├── lib/                  api client/server، env، seo، csp، format، media
├── styles/theme.css      تنها منبع رنگ‌ها و توکن‌ها
└── proxy.ts              nonce برای CSP + تمدید خودکار توکن
```

## ۲. تم و رنگ‌ها (تغییر آسان)

همه‌ی رنگ‌ها فقط در `src/styles/theme.css` تعریف شده‌اند و در کل کد هیچ کد رنگی (hex/rgb) وجود ندارد؛ کامپوننت‌ها فقط از کلاس‌های معنایی استفاده می‌کنند (`bg-primary`، `text-fg-muted`، `border-border`، `bg-surface-raised` ...).

- رنگ برند با `--brand-hue` و رنگ تأکیدی با `--accent-hue` تعیین می‌شود؛ با عوض‌کردن همین دو عدد کل سایت (روشن و تیره) تغییر رنگ می‌دهد.
- رنگ‌های مشتق (`primary-soft`، `primary-strong`) با `color-mix` از رنگ اصلی ساخته می‌شوند.
- **تم پیش‌فرض = تم سیستم‌عامل بازدیدکننده** (`prefers-color-scheme`). اگر کاربر دستی «روشن» یا «تیره» را از منوی تم انتخاب کند در `localStorage` ماندگار می‌شود و روی انتخاب سیستم اولویت دارد؛ گزینه‌ی «هماهنگ با سیستم» به حالت خودکار برمی‌گردد و تغییر تم سیستم‌عامل را همان لحظه دنبال می‌کند. تم قبل از اولین رندر اعمال می‌شود (بدون پرش). منطق در `lib/theme.ts` و `ThemeScript`؛ تست مرورگر: `scripts/browser_theme_test.mjs`.
- تم تیره با کلاس `dark` روی `<html>` فعال می‌شود. تم تیره یک «تیره‌ی آبی‌-لاجوردی ملایم» است نه سیاه: سطح‌ها هرچه بالاتر بیایند روشن‌ترند، متن نرم (نه سفید خالص)، و رنگ‌های وضعیت برای زمینه‌ی تیره دوباره تنظیم شده‌اند. نسبت کنتراست توکن‌ها با تست `src/styles/theme-contrast.test.ts` در هر دو تم محافظت می‌شود. رنگ پرده‌ی تیره‌ی روی تصویر/مودال (`bg-scrim`، `text-on-scrim`) هم توکن است.
- فوتر (`features/layout/footer/`): نوار مزیت‌ها، معرفی برند، لینک‌های واقعی به دسته‌ها و برندها (ساخته‌شده از داده‌ی سرور)، خدمات و حساب کاربری؛ آکاردئونی در موبایل. اطلاعات تماس، شبکه‌های اجتماعی و نماد اعتماد فقط وقتی نمایش داده می‌شوند که متغیرهای `NEXT_PUBLIC_CONTACT_*`، `NEXT_PUBLIC_SOCIAL_*` و `NEXT_PUBLIC_ENAMAD_URL` را تنظیم کنید (به JSON-LD سازمان هم اضافه می‌شوند).
- انیمیشن‌ها فقط `transform/opacity` هستند و با `prefers-reduced-motion` خاموش می‌شوند.

## ۳. رندر، cache و SEO

- همه‌ی صفحه‌های فروشگاه **SSR** هستند (برای nonce و سئو) و داده را با `fetch` و `next.tags` از API می‌گیرند. cache داده پیش‌فرض `REVALIDATE_SECONDS` (۳۰۰ ثانیه) است.
- تغییرات پنل ادمین از طریق BFF با `revalidateTag` **فوراً** در فروشگاه دیده می‌شود (tagها: `categories brands products articles banners`).
- هر صفحه‌ی قابل‌ایندکس: `generateMetadata`، canonical، hreflang (`fa-IR` و `x-default`)، Open Graph، و JSON-LD (Organization، WebSite+SearchAction، Product، BreadcrumbList، Article، FAQPage). صفحه‌های فیلترشده `noindex,follow` هستند.
- `sitemap.xml` پویا (دسته‌ها، برندها، محصولات، مقالات) و `robots.txt` مسیرهای خصوصی را می‌بندد.
- تصاویر با `next/image` (AVIF/WebP)، فونت Vazirmatn با `next/font`، اسلایدرها با Embla (RTL).

## ۴. معماری ارتباط با API

- **سرور → API:** `apiGet` (در `lib/api/server.ts`) پاسخ را با zod اعتبارسنجی می‌کند.
- **مرورگر → API:** فقط از طریق `requestJson`. درخواست‌های احرازشده به BFF می‌روند (`/bff` یا `/bff-admin`) که توکن را از کوکی httpOnly برمی‌دارد، در صورت انقضا تمدید می‌کند و به بک‌اند می‌فرستد؛ **توکن هرگز به JavaScript نمی‌رسد**.
- **پیام‌ها:** toast فقط `message` پاسخ بک‌اند را نشان می‌دهد (`notify`). متن‌های ثابت UI در `lib/strings.ts` هستند.
- **فرم‌ها:** `react-hook-form` + `zod`؛ ارقام فارسی به لاتین نرمال می‌شوند.

## ۵. امنیت

- **CSP با nonce** (در `proxy.ts` و `lib/csp.ts`): `script-src 'self' 'nonce-…' 'strict-dynamic'` بدون `unsafe-inline`؛ `object-src 'none'`؛ `frame-ancestors 'none'`.
- هدرهای `X-Frame-Options`، `X-Content-Type-Options`، `Referrer-Policy`، `Permissions-Policy`، `COOP`، `HSTS` در `next.config.ts`.
- کوکی‌ها `httpOnly` و `sameSite=lax` (و `Secure` وقتی سایت HTTPS است). IP واقعی کاربر به بک‌اند برای محدودیت ورود منتقل می‌شود.

## ۶. سبد خرید و checkout

سبد مهمان در `localStorage` و با قیمت‌گذاری سروری (`guest-preview`)؛ بعد از ورود خودکار ادغام می‌شود. دکمه‌ی «تأیید و پرداخت» به `/checkout` می‌رود: انتخاب/ثبت آدرس، محاسبه‌ی زنده‌ی ارسال، سپس انتقال به درگاه و بازگشت به `/payment/result`.

## ۷. ناوبری و breadcrumb

کامپوننت `Breadcrumbs` در همه‌ی صفحه‌های فروشگاه (خانه › … › صفحه‌ی فعلی) هست. در صفحه‌های قابل‌ایندکس (محصولات، دسته‌ها، برند، محصول، مقالات، شگفت‌انگیز) با `structuredData` همراه JSON-LD نوع BreadcrumbList است و در صفحه‌های خصوصی (سبد، تسویه، پروفایل، سفارش‌ها، تیکت‌ها) فقط نمایشی. در پنل ادمین `AdminBreadcrumbs` مسیر را خودکار از route و منوی ناوبری می‌سازد (پنل مدیریت › گروه › بخش › جدید/ویرایش/جزئیات). تست مرورگر: `scripts/browser_breadcrumbs_test.mjs`.

## ناوبری

دسکتاپ: drawer سمت راست با دسته‌های تو در تو و تب «بر اساس برند» فقط در صفحه‌ی **`/products`** (صفحه‌ی مستقل همه‌ی محصولات با فیلتر، مرتب‌سازی و صفحه‌بندی) نمایش داده می‌شود؛ صفحه‌ی خانه کارت‌های دسته‌بندی و اسلایدرها را دارد. لینک «محصولات» در هدر و فوتر هست. موبایل: نوار شیشه‌ای شناور پایین (خانه، دسته‌بندی، سبد خرید، پروفایل) که خانه به‌صورت پیش‌فرض انتخاب است.

## ۸. پنل ادمین

مسیر `/admin` (ورود در `/admin/login`، فقط سوپریوزر؛ کوکی‌های جدا). ساخته شده با چند الگوی تکرارشونده: `ResourceCrud` (لیست + مودال ساخت/ویرایش از روی تعریف فیلدها)، `ResourceList`، `DataTable`، `ReportPage`، نمودارهای SVG سبک که رنگ را از تم می‌گیرند. راهنمای کاربری: `docs/admin-guide.md`.

## ۸.۱ انبار و آموزش tooltip

- **انبار** در `src/features/inventory`: صفحه‌ها زیر `/admin/inventory/{stock,movements,receipts,stocktakes,suppliers}` هستند. فرم‌ها با react-hook-form و zod نوشته شده‌اند (`lib/schemas.ts`) و همه‌ی پیام‌های موفقیت و خطا از پاسخ بک‌اند می‌آید.
- **ورودی عددی:** `NumericInput` و `PriceInput` فلش بالا/پایین داخل ورودی و کلیدهای ArrowUp/ArrowDown دارند (`step`، `min`، `max`؛ پیش‌فرض گام ۱ و برای قیمت ۱۰۰۰). برای ورودی عددی جدید فقط از همین دو کامپوننت استفاده کنید.
- **آموزش گام‌به‌گام** در `src/features/onboarding`، مستقل از انبار و قابل استفاده در هر صفحه:
  - مراحل را یک بار در یک `TourConfig` (`id`، `version`، `steps[{target, title, body}]`) تعریف کنید و روی عنصر هدف `data-tour="..."` بگذارید.
  - در صفحه: `const tour = useTour({ ...config, ready })` و `<Tour tour={tour} />` و `<TourHelpButton tour={tour} />`. `ready` را وقتی `true` کنید که محتوای صفحه رندر شده است.
  - با اولین ورود، آموزش خودکار شروع می‌شود. با «متوجه شدم»، «رد کردن آموزش» یا Esc در `localStorage` (کلید `homeplus.tours.seen`) ثبت می‌شود و دیگر خودکار نمایش داده نمی‌شود. دکمه‌ی «راهنمای این صفحه» آن را دوباره نشان می‌دهد. با بالا بردن `version` یک آموزش به‌روزشده دوباره به همه نشان داده می‌شود.
  - گام‌هایی که عنصرشان در صفحه نیست (مثلاً فهرست خالی) خودکار حذف می‌شوند. موقعیت tooltip همیشه داخل صفحه می‌ماند (موبایل هم).
- وضعیت «دیده‌شده» در مرورگر ذخیره می‌شود (نه روی سرور)؛ یعنی هر مرورگر یک‌بار آموزش را می‌بیند.

## ۹. متغیرهای محیطی

| متغیر | نوع | توضیح |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | عمومی | آدرس سایت (canonical، sitemap، کوکی Secure) |
| `NEXT_PUBLIC_SITE_NAME` | عمومی | نام برند |
| `NEXT_PUBLIC_API_URL` | عمومی | آدرس API برای درخواست‌های عمومی مرورگر |
| `NEXT_PUBLIC_MEDIA_URL` | عمومی | مبدأ فایل‌های رسانه |
| `API_INTERNAL_URL` | سرور | آدرس داخلی API (مثلاً `http://backend:8000/api`) |
| `REVALIDATE_SECONDS` | سرور | عمر cache داده |
| `PRODUCTS_PAGE_SIZE` | سرور | اندازه‌ی صفحه‌ی لیست |
| `ACCESS_COOKIE_MAX_AGE` / `REFRESH_COOKIE_MAX_AGE` | سرور | عمر کوکی‌ها (ثانیه) |

متغیرها در `src/lib/env/public.ts` و `server.ts` با zod اعتبارسنجی می‌شوند و نبودشان هنگام شروع خطا می‌دهد.

## ۱۰. دستورها و تست

```bash
cd frontend
npm ci
npm run dev          # توسعه
npm run lint && npm run typecheck
npm test             # vitest (۴۸ تست: schemaها، فرم‌ها، CSP، کامپوننت‌ها، parserهای کمکی)
npm run build        # بیلد production (standalone)
npm run brand        # ساخت دوباره‌ی لوگو و آیکن‌ها
npm run og           # ساخت دوباره‌ی کارت‌های Open Graph در public/og (به Google Chrome نصب‌شده نیاز دارد)
```

قواعد کدنویسی: کامپوننت‌های کوچک و reusable، کامنت فقط انگلیسی، بدون رنگ ثابت، بدون `any`، پیام کاربر فقط از بک‌اند.

## ۱۱. صفحه‌ی تیکت (چت)

`features/tickets/components/ticket-chat.tsx`: گفتگوی تیکت شبیه پیام‌رسان است: حباب پیام مشتری (سمت شروع، رنگ برند) و پشتیبان (آواتار و برچسب «پشتیبانی»)، جداکننده‌ی روز شمسی، ساعت و تیک ارسال، پیوست‌ها (تصویر به‌صورت بندانگشتی، فایل‌ها به‌صورت چیپ با حجم و دانلود احرازشده)، و نوار نوشتن چسبیده به پایین. **Enter ارسال می‌کند و Shift+Enter خط جدید می‌سازد**؛ پیام فوراً (خوش‌بینانه) نمایش داده می‌شود و پاسخ جدید پشتیبان تا وقتی تب باز است هر ۱۰ ثانیه خودکار می‌آید. وقتی تیکت بسته است نوار نوشتن با «بازگشایی» و امتیازدهی ستاره‌ای عوض می‌شود. تست مرورگر: `scripts/browser_ticket_chat_test.mjs`.

## ۱۲. اسلایدرها (حرکت خودکار)

همه‌ی اسلایدرهای صفحه‌ی خانه (هیرو، شگفت‌انگیز، برندها، پرفروش‌ها) خودکار اسلاید می‌خورند (`lib/hooks/use-autoplay.ts`): هر ۳ تا ۵ ثانیه یک گام و در انتها برگشت به اولین اسلاید. با نگه‌داشتن ماوس، لمس یا focus متوقف می‌شوند، وقتی خارج از صفحه‌اند یا تب پنهان است کار نمی‌کنند، و برای کاربرانی که `prefers-reduced-motion` دارند خاموش‌اند. اسلایدری که همه‌ی آیتم‌هایش در یک صفحه جا شوند (مثلاً چند برند) چیزی برای حرکت ندارد. تست مرورگر: `scripts/browser_sliders_test.mjs`.

## ۱۳. دسترسی‌ها در پنل

`/accounts/me/` فهرست `permissions` را برمی‌گرداند. هر آیتم `features/admin/lib/navigation.ts` یک `permission` دارد؛ منو، جستجوی منو، `AccessGate` (صفحه‌ی بدون دسترسی اصلاً رندر نمی‌شود)، داشبورد و دسته‌های اعلان از همان استفاده می‌کنند. صفحه‌ی جدید پنل باید `permission` داشته باشد. صفحه‌ی ورود یک طرح خطی آشپزخانه دارد که با رفتن روی فرم چراغش روشن می‌شود و داشبورد دور فهرست کارهای مانده چیده شده است (`components/login/kitchen-scene.tsx`، `components/dashboard/task-list.tsx`).

## ۱۴. ویرایشگر متن

`components/rich-text/drag-auto-scroll.ts` هنگام انتخاب متن با ماوس، نزدیک لبه‌ی بالا یا پایین صفحه را حرکت می‌دهد. `keep-focused-field-visible.tsx` فقط وقتی صفحه را جابه‌جا می‌کند که کیبورد گوشی باز باشد.

## ۱۵. تصاویر اشتراک‌گذاری (Open Graph)

همه‌ی کارت‌ها ۱۲۰۰×۶۳۰ و JPEG هستند. کارت‌های ثابت (صفحه‌ها و همه‌ی دسته‌ها) در `public/og` قرار دارند و با `npm run og` از متن‌های `scripts/og/cards.mjs`، فهرست `scripts/og/categories.json`، قالب `scripts/og/template.mjs` و تصویرهای `frontend/brand-src/og` ساخته می‌شوند. عکس محصول و کاور مقاله هنگام درخواست روی قاب برند قرار می‌گیرد (`/og/product/<slug>` و `/og/article/<slug>`، در `lib/og/compose.ts`). برای دسته‌ی جدید یک سطر به `categories.json` و یک تصویر هم‌نام اضافه و دستور را اجرا کنید؛ تا آن زمان کارت دسته‌ی والد نمایش داده می‌شود. متادیتای هر صفحه باید از `listingMetadata` یا `socialMetadata` ساخته شود، چون Next.js شیء `openGraph` صفحه را جایگزین نسخه‌ی layout می‌کند و تصویر پیش‌فرض از دست می‌رود.
