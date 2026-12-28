# گالری — فروشگاه اینترنتی

فروشگاه گالری با نسخه‌ی فارسی و راست‌چین، حالت شب (دارک مود) و پنل مدیریت.
پنل مدیریت با بک‌اند PHP + SQLite کار می‌کند و می‌توان محصول اضافه یا حذف کرد، قیمت را عوض کرد و درصد تخفیف گذاشت.
درصد تخفیف روی تصویر محصول می‌آید، قیمت قبلی با خط روی آن نمایش داده می‌شود و قیمت جدید با تخفیف نشان داده می‌شود.

## ساختار پروژه

```
src/                 فرانت‌اند (React + Vite + Tailwind)
  app/pages/Admin.tsx   پنل مدیریت: /admin
  app/lib/              API، سبد خرید، کاتالوگ، تم
  data/products.ts      نوع داده‌ها و دسته‌بندی‌ها
backend/             بک‌اند و دیتابیس (قابل آپلود روی هاست)
  api.php              تنها نقطه‌ی ورود API
  db.php               اتصال SQLite و ساخت اولیه‌ی دیتابیس
  schema.sql           ساختار جدول‌ها
  seed/products.json   محصولات اولیه
  config.json          رمز مدیر و کلید امضای توکن
  data/store.sqlite    فایل دیتابیس (خودکار ساخته می‌شود)
  uploads/             تصاویر بارگذاری‌شده
  dev-server.ts        هم‌ارز محلی API برای اجرا بدون PHP
```

## اجرا روی سیستم خودتان

```sh
bun install
bun run api      # API روی http://127.0.0.1:8787 (با Bun، بدون نیاز به PHP)
bun run dev      # سایت روی http://localhost:5173
```

اگر PHP 8 دارید، می‌توانید به‌جای `bun run api` از `bun run api:php` استفاده کنید. هر دو از همان فایل دیتابیس و همان API استفاده می‌کنند.

بررسی نوع‌ها، ساخت نسخه‌ی نهایی و تست بک‌اند:

```sh
bun run typecheck
bun run build
bun test         # تست‌های بک‌اند PHP؛ اگر PHP نصب نباشد رد می‌شوند (PHP_BIN هم قابل تنظیم است)
```

## پنل مدیریت

نشانی: `/admin` (در فوتر هم پیوند «ورود مدیر» هست).

- رمز پیش‌فرض: `admin1234`
- در پنل می‌توانید محصول اضافه کنید، ویرایش کنید، حذف کنید، تصویر بارگذاری کنید و درصد تخفیف بگذارید.
- پیش‌نمایش قیمت بعد از تخفیف همان‌جا در فرم نمایش داده می‌شود.

**قبل از انتشار روی هاست این دو مورد را در `backend/config.json` عوض کنید:**

1. `admin_password_hash` را با چاپ هش رمز جدید جایگزین کنید:
   ```sh
   php -r 'echo password_hash("رمز-جدید-شما", PASSWORD_DEFAULT), PHP_EOL;'
   ```
2. `secret` را به یک رشته‌ی تصادفی طولانی (مثلاً ۳۲ بایت هگز) تغییر دهید تا توکن‌های قبلی باطل شوند.

## آپلود روی هاست اشتراکی (cPanel / Apache)

1. `bun run build` را اجرا کنید. خروجی در پوشه‌ی `dist/` است.
2. محتوای `dist/` را در `public_html` بگذارید (فایل مخفی `.htaccess` هم باید کپی شود).
3. پوشه‌ی `backend/` را داخل `public_html/backend/` کپی کنید.
4. دسترسی نوشتن به `public_html/backend/data/` و `public_html/backend/uploads/` بدهید (مثلاً `755` یا `775`).
5. پوشه‌ی `backend/data` نباید از مرورگر قابل خواندن باشد؛ فایل‌های `.htaccess` داخل `backend/` این کار را انجام می‌دهند.

فایل `.htaccess` ریشه‌ی سایت این کارها را انجام می‌دهد:

- `/api/*` را به `backend/api.php` می‌فرستد.
- `/uploads/*` را به `backend/uploads/` می‌فرستد.
- بقیه‌ی نشانی‌ها را به برنامه‌ی React می‌دهد (SPA).

اگر هاست به‌جای Apache از Nginx استفاده می‌کند، همین سه قاعده را در تنظیمات Nginx پیاده کنید. بک‌اند فقط به PHP نسخه‌ی ۸ و افزونه‌ی `pdo_sqlite` نیاز دارد.

## API

| متد | نشانی | دسترسی | کار |
| --- | --- | --- | --- |
| GET | `/api/health` | عمومی | بررسی سلامت |
| GET | `/api/products` | عمومی | فهرست محصولات |
| GET | `/api/products/{slug}` | عمومی | یک محصول |
| POST | `/api/login` | عمومی | گرفتن توکن مدیر |
| GET | `/api/me` | مدیر | بررسی توکن |
| POST | `/api/products` | مدیر | افزودن محصول |
| PUT | `/api/products/{slug}` | مدیر | ویرایش محصول (قیمت، تخفیف و…) |
| DELETE | `/api/products/{slug}` | مدیر | حذف محصول |
| POST | `/api/upload` | مدیر | بارگذاری تصویر (حداکثر ۵ مگابایت) |
| POST | `/api/orders` | عمومی | سفارش آزمایشی |
| POST | `/api/newsletter` | عمومی | عضویت آزمایشی خبرنامه |

فیلدهای محصول: `name`, `slug`, `category` (`ceramics`, `textiles`, `lighting`, `kitchen`, `home`), `price` (قیمت اصلی به تومان), `discount` (۰ تا ۹۵), `image`, `badge` (`New`, `Bestseller`, `Low stock`), `short`, `description`, `details`, `materials`, `options`, `featured`.
قیمت نهایی در فرانت‌اند از روی `price` و `discount` حساب می‌شود.
