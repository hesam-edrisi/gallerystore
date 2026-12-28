<?php
// Router for the PHP built-in server, used only for local development:
//   php -S 127.0.0.1:8787 -t backend backend/router.php
// Static files in uploads/ are served as-is; /api/* goes to api.php.

$path = (string) parse_url((string) ($_SERVER['REQUEST_URI'] ?? '/'), PHP_URL_PATH);

if (str_starts_with($path, '/api/') || $path === '/api') {
    $_SERVER['SCRIPT_NAME'] = '/api.php';
    require __DIR__ . '/api.php';
    return true;
}

$file = realpath(__DIR__ . $path);
if ($path !== '/' && $file !== false && is_file($file) && str_starts_with($file, __DIR__ . DIRECTORY_SEPARATOR . 'uploads')) {
    return false; // let the built-in server serve the uploaded image
}

http_response_code(404);
header('Content-Type: application/json; charset=utf-8');
echo json_encode(['error' => 'Not found.']);
return true;
