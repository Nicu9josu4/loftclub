<?php
// Router for PHP's built-in server (local development only).
// Mirrors api/lib/.htaccess: internal files are never served.
$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
if (str_starts_with($path, '/api/lib')) {
    http_response_code(403);
    exit('Forbidden');
}
return false; // let the built-in server serve public/api/*.php as-is
