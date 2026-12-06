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
//
// Alternatively (or on top of it) the values can come from environment variables that PHP
// can see, e.g. Plesk → Apache & nginx Settings → Additional Apache directives:
//   SetEnv DB_NAME loftclub_app
// Variables set in Plesk's Node.js section are NOT visible to PHP.
// An environment variable that is set wins over the same value in config.php.
function config(): array
{
    static $cfg = null;
    if ($cfg !== null) return $cfg;

    $file = null;
    foreach (array_filter([
        getenv('LOFTCLUB_CONFIG') ?: null,
        dirname(__DIR__, 3) . '/private/config.php',
        dirname(__DIR__, 4) . '/private/config.php',
    ]) as $candidate) {
        if (is_file($candidate)) {
            $file = $candidate;
            break;
        }
    }
    $c = $file ? require $file : [];
    if (!is_array($c)) $c = [];

    $dbName = env_value('DB_NAME');
    if ($dbName !== null) {
        $host = env_value('DB_HOST') ?? 'localhost';
        $port = env_value('DB_PORT') ?? '3306';
        $c['db']['dsn'] = "mysql:host=$host;port=$port;dbname=$dbName;charset=utf8mb4";
    }
    $map = [
        'DB_USER'     => ['db', 'user'],
        'DB_PASSWORD' => ['db', 'pass'],
        'SETUP_TOKEN' => ['setup_token'],
        'SITE_URL'    => ['site_url'],
        'MAIL_TO'     => ['mail', 'to'],
        'MAIL_FROM'   => ['mail', 'from'],
    ];
    foreach ($map as $name => $path) {
        $v = env_value($name);
        if ($v === null) continue;
        if (count($path) === 1) $c[$path[0]] = $v;
        else $c[$path[0]][$path[1]] = $v;
    }

    if (empty($c['db']['dsn']) || !isset($c['db']['user'], $c['db']['pass'])) json_error('config', 500);
    return $cfg = $c;
}

// Environment value from getenv() or $_SERVER. Apache adds a REDIRECT_ prefix to SetEnv
// variables after an internal rewrite, so that form is checked too. Empty = not set.
function env_value(string $name): ?string
{
    foreach ([getenv($name), $_SERVER[$name] ?? false, $_SERVER['REDIRECT_' . $name] ?? false, $_ENV[$name] ?? false] as $v) {
        if (is_string($v) && $v !== '') return $v;
    }
    return null;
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
            PDO::ATTR_STRINGIFY_FETCHES  => false,
        ]);
        // NOW() / CURRENT_TIMESTAMP in Chișinău time (+02:00 in winter, +03:00 in summer).
        // A numeric offset works even where the server has no time-zone tables loaded.
        $pdo->exec("SET time_zone = '" . date('P') . "'");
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
    $pdo->prepare('DELETE FROM rate_events WHERE at < NOW() - INTERVAL 1 DAY')->execute();
    $q = $pdo->prepare('SELECT COUNT(*) FROM rate_events WHERE kind = ? AND ip = ? AND at > NOW() - INTERVAL ? SECOND');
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
    $q = db()->prepare('SELECT value FROM settings WHERE `key` = ?');
    $q->execute([$key]);
    $v = $q->fetchColumn();
    return $v === false ? $default : json_decode($v, true);
}

function save_setting(string $key, $value): void
{
    db()->prepare('INSERT INTO settings (`key`, value) VALUES (?, ?)
                   ON DUPLICATE KEY UPDATE value = VALUES(value)')
        ->execute([$key, json_encode($value, JSON_UNESCAPED_UNICODE)]);
}

// Run lib/schema.sql (statements end with ";" at the end of a line)
function run_schema(): void
{
    $sql = preg_replace('/^\s*--.*$/m', '', file_get_contents(__DIR__ . '/schema.sql'));
    foreach (preg_split('/;\s*$/m', $sql) as $stmt) {
        if (trim($stmt) !== '') db()->exec($stmt);
    }
}

// MariaDB returns 0/1 and numbers; the browser expects real booleans and numbers
const BOOL_FIELDS = ['standing', 'price_manual', 'advance_paid'];
const INT_FIELDS = ['id', 'guests', 'catering_guests', 'base_price', 'extra_minutes', 'extra_price', 'guests_price', 'discount', 'total', 'advance'];

function typed_booking(array $b): array
{
    foreach (BOOL_FIELDS as $k) if (array_key_exists($k, $b)) $b[$k] = (bool)$b[$k];
    foreach (INT_FIELDS as $k) if (array_key_exists($k, $b)) $b[$k] = (int)$b[$k];
    return $b;
}

function site_url(string $path = ''): string
{
    return rtrim(config()['site_url'] ?? 'https://loftclub.md', '/') . '/' . ltrim($path, '/');
}
