<?php
// Shared start-up for every API endpoint: config, database, JSON helpers.
// The api/lib/ folder is blocked from the browser by api/lib/.htaccess.
declare(strict_types=1);

if (!defined('LOFTCLUB')) define('LOFTCLUB', true);
date_default_timezone_set('Europe/Chisinau');
mb_internal_encoding('UTF-8');

require_once __DIR__ . '/rules.php';
require_once __DIR__ . '/mailer.php';

// private/config.php lives OUTSIDE the public web folder:
//   server: /private/config.php next to /httpdocs  (uploaded by scripts/deploy-ftp.mjs)
//   local:  <project>/private/config.php            (api/ is served from public/)
function config(): array
{
    static $cfg = null;
    if ($cfg !== null) return $cfg;
    $candidates = array_filter([
        getenv('LOFTCLUB_CONFIG') ?: null,
        dirname(__DIR__, 3) . '/private/config.php',
        dirname(__DIR__, 4) . '/private/config.php',
    ]);
    foreach ($candidates as $file) {
        if (is_file($file)) return $cfg = require $file;
    }
    json_error('config', 500);
}

function db(): PDO
{
    static $pdo = null;
    if ($pdo) return $pdo;
    $c = config()['db'];
    try {
        $pdo = new PDO($c['dsn'], $c['user'], $c['pass'], [
            PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES   => false,
        ]);
        $pdo->exec("SET TIME ZONE 'Europe/Chisinau'");
    } catch (PDOException $e) {
        error_log('loftclub db: ' . $e->getMessage());
        json_error('db', 500);
    }
    return $pdo;
}

function json_out(array $data, int $status = 200): void
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    header('X-Robots-Tag: noindex');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function json_error(string $error, int $status = 400, array $extra = []): void
{
    json_out(['ok' => false, 'error' => $error] + $extra, $status);
}

function json_input(): array
{
    $data = json_decode(file_get_contents('php://input') ?: '', true);
    return is_array($data) ? $data : [];
}

function client_ip(): string
{
    return substr((string)($_SERVER['REMOTE_ADDR'] ?? ''), 0, 64);
}

// Trimmed single-line (or multi-line) text with a length limit
function clean($v, int $max = 200, bool $multiline = false): string
{
    $v = is_scalar($v) ? (string)$v : '';
    $v = str_replace(["\r", "\0"], '', $v);
    if (!$multiline) $v = str_replace("\n", ' ', $v);
    return mb_substr(trim($v), 0, $max);
}

// Allow at most $max events of $kind per IP in the last $seconds
function rate_limit(string $kind, int $max, int $seconds): bool
{
    $pdo = db();
    $pdo->prepare("DELETE FROM rate_events WHERE at < now() - interval '1 day'")->execute();
    $q = $pdo->prepare("SELECT count(*) FROM rate_events WHERE kind = ? AND ip = ? AND at > now() - make_interval(secs => ?)");
    $q->execute([$kind, client_ip(), $seconds]);
    return (int)$q->fetchColumn() < $max;
}

function rate_hit(string $kind): void
{
    db()->prepare('INSERT INTO rate_events (kind, ip) VALUES (?, ?)')->execute([$kind, client_ip()]);
}

// Receipt code like K7M2-X9QA (no 0/O/1/I to avoid confusion)
function new_code(): string
{
    $alphabet = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
    $s = '';
    for ($i = 0; $i < 8; $i++) $s .= $alphabet[random_int(0, 31)];
    return substr($s, 0, 4) . '-' . substr($s, 4);
}

function setting(string $key, $default = null)
{
    $q = db()->prepare('SELECT value FROM settings WHERE key = ?');
    $q->execute([$key]);
    $v = $q->fetchColumn();
    return $v === false ? $default : json_decode($v, true);
}

function save_setting(string $key, $value): void
{
    db()->prepare('INSERT INTO settings (key, value) VALUES (?, ?::jsonb)
                   ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()')
        ->execute([$key, json_encode($value, JSON_UNESCAPED_UNICODE)]);
}

function site_url(string $path = ''): string
{
    return rtrim(config()['site_url'] ?? 'https://loftclub.md', '/') . '/' . ltrim($path, '/');
}
