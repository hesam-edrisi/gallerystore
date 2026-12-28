<?php
declare(strict_types=1);

// SQLite connection for the gallery store. The database file is created on
// first run in backend/data/store.sqlite and filled with seed/products.json.

function store_config(): array
{
    static $config = null;
    if ($config === null) {
        $raw = @file_get_contents(__DIR__ . '/config.json');
        $config = $raw ? (json_decode($raw, true) ?: []) : [];
        $config += [
            'admin_password_hash' => '',
            'secret' => 'insecure-default-secret',
            'token_days' => 7,
        ];
    }
    return $config;
}

function store_db(): PDO
{
    static $pdo = null;
    if ($pdo instanceof PDO) {
        return $pdo;
    }
    $dir = __DIR__ . '/data';
    if (!is_dir($dir)) {
        @mkdir($dir, 0775, true);
    }
    $file = $dir . '/store.sqlite';
    $fresh = !is_file($file);
    $pdo = new PDO('sqlite:' . $file, null, null, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    ]);
    $pdo->exec('PRAGMA busy_timeout = 3000');
    $has = (int) $pdo->query("SELECT COUNT(*) FROM sqlite_master WHERE type = 'table' AND name = 'products'")->fetchColumn();
    if ($fresh || $has === 0) {
        $pdo->exec((string) file_get_contents(__DIR__ . '/schema.sql'));
        $seed = json_decode((string) file_get_contents(__DIR__ . '/seed/products.json'), true) ?: [];
        $insert = $pdo->prepare(
            'INSERT OR IGNORE INTO products (slug, name, category, price, discount, image, badge, short, description, details, materials, options, featured)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
        );
        $pdo->beginTransaction();
        foreach ($seed as $p) {
            $insert->execute([
                $p['slug'],
                $p['name'],
                $p['category'],
                (int) $p['price'],
                (int) ($p['discount'] ?? 0),
                $p['image'],
                $p['badge'] ?? '',
                $p['short'] ?? '',
                $p['description'] ?? '',
                json_encode($p['details'] ?? [], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
                $p['materials'] ?? '',
                isset($p['options']) && $p['options'] ? json_encode($p['options'], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) : '',
                !empty($p['featured']) ? 1 : 0,
            ]);
        }
        $pdo->commit();
    }
    return $pdo;
}

function product_from_row(array $row): array
{
    $options = $row['options'] !== '' ? json_decode((string) $row['options'], true) : null;
    $badge = (string) $row['badge'];
    return [
        'slug' => (string) $row['slug'],
        'name' => (string) $row['name'],
        'category' => (string) $row['category'],
        'price' => (int) $row['price'],
        'discount' => (int) $row['discount'],
        'image' => (string) $row['image'],
        'badge' => $badge !== '' ? $badge : null,
        'short' => (string) $row['short'],
        'description' => (string) $row['description'],
        'details' => json_decode((string) $row['details'], true) ?: [],
        'materials' => (string) $row['materials'],
        'options' => is_array($options) ? $options : null,
        'featured' => (bool) $row['featured'],
    ];
}
