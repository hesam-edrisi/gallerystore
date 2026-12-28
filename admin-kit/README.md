# پنل ادمین (`AdminPanel`)

کامپوننت آماده‌ی ورود مدیر و مدیریت محصولات: ورود با رمز، لیست محصولات با جستجو و فیلتر دسته‌بندی، افزودن، ویرایش، حذف، تخفیف، بارگذاری تصویر و تم روشن/تاریک. رابط کاربری فارسی و راست‌به‌چپ است.

## فایل‌ها

```
src/
  AdminPanel.tsx   کامپوننت اصلی (ورود + داشبورد + فرم محصول)
  admin-api.ts     کلاینت API (ورود، نشست، محصولات، بارگذاری تصویر)
  admin-types.ts   تایپ‌ها، دسته‌بندی‌ها، برچسب‌ها، قیمت نهایی، قالب پول
  admin.css        رنگ‌ها و استایل‌های اختصاصی (Tailwind v4، با پیشوند ak-)
backend/           بک‌اند نمونه‌ی آماده (PHP 8 + SQLite) برای همین API
```

## افزودن به پروژه‌ی دیگر

پیش‌نیازها: React 18 یا 19، Tailwind CSS v4، پکیج‌های `lucide-react` و `@fontsource-variable/vazirmatn`.

```bash
bun add lucide-react @fontsource-variable/vazirmatn
```

1. پوشه‌ی `src/` این کیت را داخل پروژه کپی کنید؛ مثلاً به `src/components/admin/`.
2. در فایل CSS اصلی پروژه (همان که `@import 'tailwindcss'` دارد) این دو خط را اضافه کنید؛ مسیر را با محل کپی کیت یکی کنید:

   ```css
   @import 'tailwindcss';
   @import '@fontsource-variable/vazirmatn';
   @import './components/admin/admin.css';
   ```

   این import لازم است؛ بدون آن Tailwind کلاس‌های `ak-` را نمی‌سازد. توکن‌های `admin.css` با `ak-` شروع می‌شوند، پس با تم پروژه‌ی شما تداخل نمی‌کنند.

3. در مسیر `/admin` کامپوننت را نمایش دهید. اگر پروژه React Router دارد:

   ```tsx
   import { AdminPanel } from './components/admin/AdminPanel'

   <Route path="/admin" element={<AdminPanel />} />
   ```

   اگر هدر و فوتر سایت در همه‌ی مسیرها نمایش داده می‌شوند، برای مسیر `/admin` آن‌ها را پنهان کنید.

## Props

| نام | پیش‌فرض | توضیح |
| --- | --- | --- |
| `apiBase` | `'/api'` | آدرس ریشه‌ی API |
| `tokenKey` | `'gallery-admin-token'` | کلید ذخیره‌ی توکن در `localStorage` |
| `title` | `'پنل مدیریت'` | عنوان بالای پنل |
| `homeUrl` | `'/'` | لینک بازگشت به سایت |
| `homeLabel` | `'مشاهده‌ی فروشگاه'` | متن لینک بازگشت |
| `categories` | ۵ دسته‌ی نمونه | `{ key, label }[]`؛ باید با مقادیر مجاز بک‌اند یکی باشد |
| `badges` | بدون برچسب، جدید، پرفروش، موجودی کم | `{ key, label }[]`؛ مقدار `key` همان چیزی است که در بک‌اند ذخیره می‌شود |
| `showThemeToggle` | `true` | نمایش دکمه‌ی تم روشن/تاریک |

## API موردنیاز

کامپوننت با این مسیرها کار می‌کند (همه JSON، به‌جز بارگذاری که `multipart/form-data` است):

| متد | مسیر | احراز هویت | ورودی | خروجی |
| --- | --- | --- | --- | --- |
| POST | `/login` | ندارد | `{ password }` | `{ token }` |
| GET | `/me` | `Authorization: Bearer <token>` | — | `{ ok: true }` یا خطای 401 |
| GET | `/products` | ندارد | — | `{ products: Product[] }` |
| POST | `/products` | Bearer | `ProductInput` | `{ product }` |
| PUT | `/products/:slug` | Bearer | `ProductInput` | `{ product }` |
| DELETE | `/products/:slug` | Bearer | — | `{ ok: true }` |
| POST | `/upload` | Bearer | فیلد `file` (jpg/png/webp/gif، حداکثر ۵ مگابایت) | `{ url }` |

خطاها به شکل `{ "error": "پیام فارسی" }` با کد وضعیت مناسب برگردانده می‌شوند؛ همین پیام در فرم نمایش داده می‌شود.

شکل `Product` و `ProductInput` در `admin-types.ts` است. اگر بک‌اند شما فیلدهای دیگری دارد، همان دو تایپ و فیلدهای فرم را در `AdminPanel.tsx` تغییر دهید.

## بک‌اند نمونه (`backend/`)

همین API با PHP 8 و SQLite در پوشه‌ی `backend/` آماده است. برای اجرای محلی:

```bash
php -S 127.0.0.1:8787 -t backend backend/router.php
```

- رمز پیش‌فرض: `admin1234`
- برای عوض کردن رمز، هش جدید بسازید و در `backend/config.json` در `admin_password_hash` بگذارید:

  ```bash
  php -r "echo password_hash('رمز-جدید', PASSWORD_DEFAULT);"
  ```

- مقدار `secret` در `config.json` را هم به یک رشته‌ی تصادفی طولانی تغییر دهید؛ توکن مدیر با همین مقدار امضا می‌شود.
- در هاست اشتراکی، محتوای `backend/` را کنار فایل‌های سایت بگذارید و `/api/*` را به `backend/api.php` و `/uploads/*` را به `backend/uploads/` هدایت کنید (فایل‌های `.htaccess` همین کار را انجام می‌دهند).
- چون API و پنل روی یک دامنه هستند، `apiBase` پیش‌فرض کار می‌کند. اگر API روی دامنه‌ی دیگری است، `apiBase` را کامل بنویسید و CORS را روی بک‌اند فعال کنید.

## نکات

- توکن مدیر در `localStorage` نگه داشته می‌شود و در هر درخواست مدیریتی به‌صورت هدر `Authorization: Bearer <token>` فرستاده می‌شود.
- بعد از ذخیره یا حذف، لیست محصولات خودکار تازه می‌شود. برای تازه‌سازی فروشگاه، رویداد `storage` مرورگر را بشنوید یا صفحه‌ی فروشگاه را رفرش کنید.
- استایل‌ها با Tailwind v4 نوشته شده‌اند. در پروژه‌ای که Tailwind v3 دارد، باید توکن‌های `admin.css` را به `tailwind.config` و کلاس‌های `ak-` را به رنگ‌های پروژه نگاشت کنید.
