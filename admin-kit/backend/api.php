<?php
declare(strict_types=1);

// Gallery store API — a single PHP file that talks to SQLite (backend/data).
// Works on any shared host with PHP 8 and the pdo_sqlite extension.
// Routes are read from the path (/api/products) or from ?r=products.

require __DIR__ . '/db.php';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

final class ApiError extends RuntimeException
{
    public function __construct(string $message, public readonly int $status = 400)
    {
        parent::__construct($message);
    }
}

const CATEGORIES = ['ceramics', 'textiles', 'lighting', 'kitchen', 'home'];
const BADGES = ['', 'New', 'Bestseller', 'Low stock'];
const MAX_BODY = 32768;

function request_path(): string
{
    if (isset($_GET['r']) && is_string($_GET['r']) && $_GET['r'] !== '') {
        return '/' . trim($_GET['r'], '/');
    }
    $uri = (string) parse_url((string) ($_SERVER['REQUEST_URI'] ?? '/'), PHP_URL_PATH);
    $pos = strpos($uri, '/api');
    $path = $pos !== false ? substr($uri, $pos + 4) : $uri;
    return '/' . trim($path, '/');
}

function json_out(array $data, int $status = 200): never
{
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function b64url_encode(string $value): string
{
    return rtrim(strtr(base64_encode($value), '+/', '-_'), '=');
}

function b64url_decode(string $value): string
{
    return base64_decode(strtr($value, '-_', '+/'), true) ?: '';
}

function make_token(): string
{
    $config = store_config();
    $days = max(1, (int) $config['token_days']);
    $payload = b64url_encode((string) json_encode(['exp' => time() + $days * 86400]));
    $signature = hash_hmac('sha256', $payload, (string) $config['secret']);
    return $payload . '.' . $signature;
}

function require_admin(): void
{
    $header = $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';
    if ($header === '' && isset($_SERVER['HTTP_X_ADMIN_TOKEN'])) {
        $header = 'Bearer ' . $_SERVER['HTTP_X_ADMIN_TOKEN'];
    }
    if (stripos($header, 'Bearer ') !== 0) {
        throw new ApiError('برای انجام این کار باید وارد حساب مدیر شوید.', 401);
    }
    $token = trim(substr($header, 7));
    $parts = explode('.', $token);
    if (count($parts) !== 2) {
        throw new ApiError('نشست مدیر معتبر نیست. دوباره وارد شوید.', 401);
    }
    [$payload, $signature] = $parts;
    $expected = hash_hmac('sha256', $payload, (string) store_config()['secret']);
    if (!hash_equals($expected, $signature)) {
        throw new ApiError('نشست مدیر معتبر نیست. دوباره وارد شوید.', 401);
    }
    $data = json_decode(b64url_decode($payload), true);
    if (!is_array($data) || (int) ($data['exp'] ?? 0) < time()) {
        throw new ApiError('نشست مدیر منقضی شده است. دوباره وارد شوید.', 401);
    }
}

function read_json(): array
{
    $raw = (string) file_get_contents('php://input');
    if (strlen($raw) > MAX_BODY) {
        throw new ApiError('درخواست بیش از حد بزرگ است.', 413);
    }
    if (trim($raw) === '') {
        return [];
    }
    $data = json_decode($raw, true);
    if (!is_array($data)) {
        throw new ApiError('داده‌های ارسالی معتبر نیستند.', 400);
    }
    return $data;
}

function text_field(array $in, string $key, int $max, bool $required = false): string
{
    $value = $in[$key] ?? '';
    if ($value === null) {
        $value = '';
    }
    if (!is_string($value)) {
        throw new ApiError('مقدار فیلد «' . $key . '» معتبر نیست.', 400);
    }
    $value = trim($value);
    if ($required && $value === '') {
        throw new ApiError('فیلد «' . $key . '» را پر کنید.', 400);
    }
    if (mb_strlen($value) > $max) {
        throw new ApiError('مقدار فیلد «' . $key . '» طولانی است.', 400);
    }
    return $value;
}

function slugify(string $value): string
{
    $slug = strtolower(trim($value));
    $slug = preg_replace('/[^a-z0-9]+/', '-', $slug) ?? '';
    return trim($slug, '-');
}

function unique_slug(PDO $pdo, string $base, ?int $ignoreId = null): string
{
    $base = $base !== '' ? $base : 'item-' . bin2hex(random_bytes(3));
    $slug = $base;
    $n = 2;
    $check = $pdo->prepare('SELECT id FROM products WHERE slug = ? AND id != ?');
    while (true) {
        $check->execute([$slug, $ignoreId ?? 0]);
        if (!$check->fetchColumn()) {
            return $slug;
        }
        $slug = $base . '-' . $n++;
    }
}

function validate_product_input(array $in): array
{
    $name = text_field($in, 'name', 200, true);
    $price = $in['price'] ?? null;
    if (!is_int($price) && !(is_string($price) && ctype_digit($price))) {
        throw new ApiError('قیمت باید یک عدد صحیح باشد.', 400);
    }
    $price = (int) $price;
    if ($price < 0 || $price > 999999999999) {
        throw new ApiError('قیمت خارج از محدوده است.', 400);
    }
    $discount = $in['discount'] ?? 0;
    if (!is_int($discount) && !(is_string($discount) && ctype_digit($discount))) {
        throw new ApiError('درصد تخفیف باید یک عدد صحیح باشد.', 400);
    }
    $discount = (int) $discount;
    if ($discount < 0 || $discount > 95) {
        throw new ApiError('درصد تخفیف باید بین ۰ تا ۹۵ باشد.', 400);
    }
    $category = text_field($in, 'category', 40, true);
    if (!in_array($category, CATEGORIES, true)) {
        throw new ApiError('دسته‌بندی انتخاب‌شده معتبر نیست.', 400);
    }
    $image = text_field($in, 'image', 500, true);
    if (!preg_match('#^(/|https?://)#', $image)) {
        throw new ApiError('نشانی تصویر باید با / یا http شروع شود.', 400);
    }
    $badge = text_field($in, 'badge', 40);
    if (!in_array($badge, BADGES, true)) {
        throw new ApiError('برچسب انتخاب‌شده معتبر نیست.', 400);
    }
    $details = [];
    if (isset($in['details'])) {
        if (is_array($in['details'])) {
            foreach ($in['details'] as $line) {
                if (!is_string($line)) {
                    throw new ApiError('ویژگی‌ها باید متن باشند.', 400);
                }
                $line = trim($line);
                if ($line !== '') {
                    $details[] = mb_substr($line, 0, 300);
                }
            }
        } elseif (is_string($in['details'])) {
            foreach (preg_split('/\r?\n/', $in['details']) ?: [] as $line) {
                $line = trim($line);
                if ($line !== '') {
                    $details[] = mb_substr($line, 0, 300);
                }
            }
        } else {
            throw new ApiError('ویژگی‌ها معتبر نیستند.', 400);
        }
    }
    if (count($details) > 30) {
        throw new ApiError('تعداد ویژگی‌ها بیش از حد است.', 400);
    }
    $options = null;
    if (isset($in['options']) && $in['options'] !== null && $in['options'] !== '') {
        $raw = $in['options'];
        if (!is_array($raw) || !isset($raw['name'], $raw['values']) || !is_string($raw['name']) || !is_array($raw['values'])) {
            throw new ApiError('گزینه‌ها معتبر نیستند.', 400);
        }
        $values = [];
        foreach ($raw['values'] as $value) {
            if (is_string($value) && trim($value) !== '') {
                $values[] = mb_substr(trim($value), 0, 80);
            }
        }
        $values = array_values(array_unique($values));
        if (trim($raw['name']) !== '' && count($values) > 0) {
            $options = ['name' => mb_substr(trim($raw['name']), 0, 80), 'values' => array_slice($values, 0, 20)];
        }
    }
    return [
        'name' => $name,
        'category' => $category,
        'price' => $price,
        'discount' => $discount,
        'image' => $image,
        'badge' => $badge,
        'short' => text_field($in, 'short', 200),
        'description' => text_field($in, 'description', 4000),
        'details' => $details,
        'materials' => text_field($in, 'materials', 2000),
        'options' => $options,
        'featured' => !empty($in['featured']) ? 1 : 0,
    ];
}

function save_product(PDO $pdo, array $fields, ?string $slug, ?int $id = null): array
{
    $options = $fields['options'] ? json_encode($fields['options'], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) : '';
    $details = json_encode($fields['details'], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    if ($id === null) {
        $stmt = $pdo->prepare(
            'INSERT INTO products (slug, name, category, price, discount, image, badge, short, description, details, materials, options, featured)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
        );
        $stmt->execute([
            $slug, $fields['name'], $fields['category'], $fields['price'], $fields['discount'], $fields['image'],
            $fields['badge'], $fields['short'], $fields['description'], $details, $fields['materials'], $options, $fields['featured'],
        ]);
        $id = (int) $pdo->lastInsertId();
    } else {
        $stmt = $pdo->prepare(
            'UPDATE products SET name = ?, category = ?, price = ?, discount = ?, image = ?, badge = ?, short = ?, description = ?,
             details = ?, materials = ?, options = ?, featured = ? WHERE id = ?'
        );
        $stmt->execute([
            $fields['name'], $fields['category'], $fields['price'], $fields['discount'], $fields['image'],
            $fields['badge'], $fields['short'], $fields['description'], $details, $fields['materials'], $options, $fields['featured'], $id,
        ]);
    }
    $stmt = $pdo->prepare('SELECT * FROM products WHERE id = ?');
    $stmt->execute([$id]);
    return product_from_row($stmt->fetch() ?: []);
}

try {
    $method = strtoupper((string) ($_SERVER['REQUEST_METHOD'] ?? 'GET'));
    $path = request_path();
    $pdo = store_db();

    if ($path === '/health' && $method === 'GET') {
        json_out(['ok' => true]);
    }

    if ($path === '/products' && $method === 'GET') {
        $rows = $pdo->query('SELECT * FROM products ORDER BY id ASC')->fetchAll();
        json_out(['products' => array_map('product_from_row', $rows)]);
    }

    if ($path === '/products' && $method === 'POST') {
        require_admin();
        $in = read_json();
        $fields = validate_product_input($in);
        $slug = unique_slug($pdo, slugify(text_field($in, 'slug', 80)));
        json_out(['product' => save_product($pdo, $fields, $slug)], 201);
    }

    if (preg_match('#^/products/([a-z0-9-]+)$#', $path, $m)) {
        $slug = $m[1];
        $find = $pdo->prepare('SELECT * FROM products WHERE slug = ?');
        $find->execute([$slug]);
        $row = $find->fetch();
        if (!$row) {
            throw new ApiError('محصول پیدا نشد.', 404);
        }
        if ($method === 'GET') {
            json_out(['product' => product_from_row($row)]);
        }
        if ($method === 'PUT' || $method === 'PATCH') {
            require_admin();
            $fields = validate_product_input(read_json());
            json_out(['product' => save_product($pdo, $fields, $slug, (int) $row['id'])]);
        }
        if ($method === 'DELETE') {
            require_admin();
            $pdo->prepare('DELETE FROM products WHERE id = ?')->execute([(int) $row['id']]);
            json_out(['ok' => true]);
        }
    }

    if ($path === '/login' && $method === 'POST') {
        $in = read_json();
        $password = is_string($in['password'] ?? null) ? $in['password'] : '';
        $hash = (string) store_config()['admin_password_hash'];
        if ($hash === '' || !password_verify($password, $hash)) {
            usleep(300000);
            throw new ApiError('رمز عبور اشتباه است.', 401);
        }
        json_out(['token' => make_token()]);
    }

    if ($path === '/me' && $method === 'GET') {
        require_admin();
        json_out(['ok' => true]);
    }

    if ($path === '/upload' && $method === 'POST') {
        require_admin();
        $file = $_FILES['file'] ?? null;
        if (!is_array($file) || ($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK || !is_uploaded_file((string) $file['tmp_name'])) {
            throw new ApiError('فایلی برای بارگذاری انتخاب نشده است.', 400);
        }
        if ((int) $file['size'] > 5 * 1024 * 1024) {
            throw new ApiError('حجم تصویر نباید بیشتر از ۵ مگابایت باشد.', 413);
        }
        $mime = (new finfo(FILEINFO_MIME_TYPE))->file((string) $file['tmp_name']);
        $ext = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp', 'image/gif' => 'gif'][$mime] ?? null;
        if ($ext === null) {
            throw new ApiError('فقط تصویر JPG، PNG، WebP یا GIF مجاز است.', 400);
        }
        $dir = __DIR__ . '/uploads';
        if (!is_dir($dir)) {
            @mkdir($dir, 0775, true);
        }
        $name = bin2hex(random_bytes(8)) . '.' . $ext;
        if (!move_uploaded_file((string) $file['tmp_name'], $dir . '/' . $name)) {
            throw new ApiError('ذخیره‌ی تصویر روی سرور ممکن نشد. دسترسی پوشه‌ی uploads را بررسی کنید.', 500);
        }
        json_out(['url' => '/uploads/' . $name], 201);
    }

    if ($path === '/orders' && $method === 'POST') {
        $in = read_json();
        $email = $in['email'] ?? null;
        $items = $in['items'] ?? null;
        if (!is_string($email) || !preg_match('/^[^\s@]+@[^\s@]+\.[^\s@]+$/', $email)) {
            throw new ApiError('نشانی ایمیل معتبر وارد کنید.', 400);
        }
        if (!is_array($items) || count($items) === 0 || count($items) > 100) {
            throw new ApiError('بین ۱ تا ۱۰۰ کالا به سبد خرید اضافه کنید.', 400);
        }
        foreach ($items as $item) {
            if (!is_array($item) || !is_string($item['id'] ?? null) || !is_int($item['quantity'] ?? null) || $item['quantity'] < 1 || $item['quantity'] > 99) {
                throw new ApiError('کالاهای سبد خرید را بررسی کنید.', 400);
            }
        }
        $reference = 'YS-' . strtoupper(substr(base_convert((string) time(), 10, 36), -6));
        $pdo->prepare('INSERT INTO orders (reference, email, items, total) VALUES (?, ?, ?, ?)')
            ->execute([$reference, $email, json_encode($items, JSON_UNESCAPED_UNICODE), 0]);
        json_out(['demo' => true, 'reference' => $reference]);
    }

    if ($path === '/newsletter' && $method === 'POST') {
        $in = read_json();
        $email = $in['email'] ?? null;
        if (!is_string($email) || !preg_match('/^[^\s@]+@[^\s@]+\.[^\s@]+$/', $email)) {
            throw new ApiError('نشانی ایمیل معتبر وارد کنید.', 400);
        }
        $pdo->prepare('INSERT OR IGNORE INTO newsletter (email) VALUES (?)')->execute([$email]);
        json_out(['ok' => true, 'demo' => true]);
    }

    throw new ApiError('Not found.', 404);
} catch (ApiError $error) {
    json_out(['error' => $error->getMessage()], $error->status);
} catch (Throwable $error) {
    error_log('API error: ' . $error->getMessage());
    json_out(['error' => 'خطای داخلی سرور.'], 500);
}
