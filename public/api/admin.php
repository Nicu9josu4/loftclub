<?php
// Admin API — POST api/admin.php  { "action": "...", ... }
// Session cookie login + CSRF token (header X-CSRF) for every action after login.
declare(strict_types=1);
require __DIR__ . '/lib/bootstrap.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') json_error('method', 405);

$https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
session_name('lc_admin');
session_set_cookie_params(['lifetime' => 0, 'path' => '/', 'secure' => $https, 'httponly' => true, 'samesite' => 'Strict']);
session_start();

$in = json_input();
$action = (string)($in['action'] ?? '');

const BOOKING_COLS = "id, code, status, package, guests, standing, event_type, client_name, client_phone, client_email, lang,
    food, catering_guests, preferences, base_price, extra_minutes, extra_price, guests_price, discount, price_manual, total,
    advance, advance_paid, advance_method, admin_notes, source,
    DATE_FORMAT(starts_at, '" . SQL_TS . "') AS starts_at,
    DATE_FORMAT(ends_at, '" . SQL_TS . "') AS ends_at,
    DATE_FORMAT(busy_until, '" . SQL_TS . "') AS busy_until,
    DATE_FORMAT(created_at, '" . SQL_TS . "') AS created_at,
    DATE_FORMAT(advance_paid_at, '" . SQL_TS . "') AS advance_paid_at";

const ACTIVE = ['pending', 'approved', 'blocked']; // statuses that hold a time slot

// ---------------------------------------------------------------- public actions
if ($action === 'setup') {
    // First run only: creates the tables and the first admin. Needs setup_token from private/config.php.
    $token = (string)($in['token'] ?? '');
    $expected = (string)(config()['setup_token'] ?? '');
    if ($expected === '' || !hash_equals($expected, $token)) json_error('forbidden', 403);
    run_schema();
    if ((int)db()->query('SELECT COUNT(*) FROM admins')->fetchColumn() > 0) json_error('already_setup', 409);
    $user = strtolower(clean($in['username'] ?? '', 40));
    $pass = (string)($in['password'] ?? '');
    if (!preg_match('/^[a-z0-9._-]{3,40}$/', $user) || mb_strlen($pass) < 10) json_error('validation', 422);
    db()->prepare('INSERT INTO admins (username, name, password_hash) VALUES (?, ?, ?)')
        ->execute([$user, clean($in['name'] ?? $user, 80), password_hash($pass, PASSWORD_DEFAULT)]);
    json_out(['ok' => true]);
}

if ($action === 'login') {
    if (!rate_limit('login', 8, 900)) json_error('rate', 429);
    $q = db()->prepare('SELECT * FROM admins WHERE username = ?');
    $q->execute([strtolower(clean($in['username'] ?? '', 40))]);
    $a = $q->fetch();
    if (!$a || !password_verify((string)($in['password'] ?? ''), $a['password_hash'])) {
        rate_hit('login');
        json_error('credentials', 401);
    }
    session_regenerate_id(true);
    $_SESSION['admin_id'] = (int)$a['id'];
    $_SESSION['csrf'] = bin2hex(random_bytes(16));
    db()->prepare('UPDATE admins SET last_login_at = NOW() WHERE id = ?')->execute([$a['id']]);
    json_out(['ok' => true, 'admin' => public_admin($a), 'csrf' => $_SESSION['csrf']]);
}

// ---------------------------------------------------------------- logged-in actions
$admin = current_admin();
if (!$admin) json_error('auth', 401);
if ($action !== 'me' && !hash_equals($_SESSION['csrf'] ?? '', (string)($_SERVER['HTTP_X_CSRF'] ?? ''))) json_error('csrf', 403);

switch ($action) {
    case 'me':
        json_out(['ok' => true, 'admin' => public_admin($admin), 'csrf' => $_SESSION['csrf']]);

    case 'logout':
        $_SESSION = [];
        session_destroy();
        json_out(['ok' => true]);

    case 'lang':
        $lang = in_array($in['lang'] ?? '', ['ro', 'ru', 'en'], true) ? $in['lang'] : 'ro';
        db()->prepare('UPDATE admins SET lang = ? WHERE id = ?')->execute([$lang, $admin['id']]);
        json_out(['ok' => true]);

    case 'password':
        if (!password_verify((string)($in['current'] ?? ''), $admin['password_hash'])) json_error('credentials', 401);
        $new = (string)($in['new'] ?? '');
        if (mb_strlen($new) < 10) json_error('validation', 422);
        db()->prepare('UPDATE admins SET password_hash = ? WHERE id = ?')->execute([password_hash($new, PASSWORD_DEFAULT), $admin['id']]);
        json_out(['ok' => true]);

    case 'list':
        $where = [];
        $args = [];
        $view = (string)($in['view'] ?? 'upcoming');
        if ($view === 'pending') {
            $where[] = "status = 'pending'";
        } elseif ($view === 'upcoming') {
            $where[] = "status IN ('pending', 'approved', 'blocked') AND ends_at >= NOW() - INTERVAL 1 DAY";
        } elseif ($view === 'past') {
            $where[] = 'ends_at < NOW()';
        } elseif ($view === 'closed') {
            $where[] = "status IN ('rejected', 'cancelled')";
        }
        if (!empty($in['q'])) {
            // the table's collation (utf8mb4_unicode_ci) makes LIKE case-insensitive
            $where[] = '(client_name LIKE ? OR client_phone LIKE ? OR client_email LIKE ? OR code LIKE ?)';
            $like = '%' . clean($in['q'], 60) . '%';
            array_push($args, $like, $like, $like, $like);
        }
        $order = $view === 'upcoming' || $view === 'pending' ? 'starts_at ASC' : 'starts_at DESC';
        $sql = 'SELECT ' . BOOKING_COLS . ' FROM bookings' . ($where ? ' WHERE ' . implode(' AND ', $where) : '') . " ORDER BY $order LIMIT 300";
        $q = db()->prepare($sql);
        $q->execute($args);
        json_out(['ok' => true, 'bookings' => array_map('typed_booking', $q->fetchAll()), 'pending' => pending_count()]);

    case 'month':
        // every active booking in a date range, for the admin calendar
        $from = (string)($in['from'] ?? '');
        $to = (string)($in['to'] ?? '');
        if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $from) || !preg_match('/^\d{4}-\d{2}-\d{2}$/', $to)) json_error('range');
        $q = db()->prepare('SELECT ' . BOOKING_COLS . " FROM bookings WHERE status IN ('pending','approved','blocked')
                            AND starts_at < ? AND busy_until > ? ORDER BY starts_at");
        $q->execute([$to, $from]);
        json_out(['ok' => true, 'bookings' => array_map('typed_booking', $q->fetchAll())]);

    case 'get':
        json_out(['ok' => true, 'booking' => booking_by_id((int)($in['id'] ?? 0))]);

    case 'save':
        json_out(['ok' => true, 'booking' => save_booking($in, $admin)]);

    case 'status':
        $b = booking_by_id((int)($in['id'] ?? 0));
        $status = (string)($in['status'] ?? '');
        if (!in_array($status, ['approved', 'rejected', 'cancelled', 'pending'], true) || $b['package'] === 'block') json_error('status');
        // bringing a rejected / cancelled booking back must not overlap anything taken meanwhile
        $locked = in_array($status, ACTIVE, true) && !in_array($b['status'], ACTIVE, true);
        if ($locked) {
            lock_bookings();
            assert_free(str_replace('T', ' ', $b['starts_at']), str_replace('T', ' ', $b['busy_until']), $b['id']);
        }
        db()->prepare('UPDATE bookings SET status = ?, decided_at = NOW(), decided_by = ? WHERE id = ?')
            ->execute([$status, $admin['id'], $b['id']]);
        if ($locked) unlock_bookings();
        json_out(['ok' => true, 'booking' => booking_by_id($b['id']), 'pending' => pending_count()]);

    case 'advance':
        $b = booking_by_id((int)($in['id'] ?? 0));
        $paid = !empty($in['paid']);
        $method = in_array($in['method'] ?? '', ['bank', 'mia', 'card', 'cash'], true) ? $in['method'] : '';
        db()->prepare('UPDATE bookings SET advance_paid = ?, advance_method = ?, advance_paid_at = ' . ($paid ? 'NOW()' : 'NULL') . ' WHERE id = ?')
            ->execute([$paid ? 1 : 0, $paid ? $method : '', $b['id']]);
        json_out(['ok' => true, 'booking' => booking_by_id($b['id'])]);

    case 'delete':
        // only manual blocks can be deleted; real bookings are cancelled / rejected instead
        $b = booking_by_id((int)($in['id'] ?? 0));
        if ($b['package'] !== 'block') json_error('status');
        db()->prepare('DELETE FROM bookings WHERE id = ?')->execute([$b['id']]);
        json_out(['ok' => true]);

    case 'send_receipt':
        $b = booking_by_id((int)($in['id'] ?? 0));
        if (!filter_var($b['client_email'], FILTER_VALIDATE_EMAIL)) json_error('email', 422);
        $raw = db()->prepare('SELECT * FROM bookings WHERE id = ?');
        $raw->execute([$b['id']]);
        if (!mail_receipt($raw->fetch())) json_error('mail', 502);
        json_out(['ok' => true]);

    case 'settings':
        json_out(['ok' => true, 'rules' => rules(), 'company' => setting('company', new stdClass()), 'defaults' => DEFAULT_RULES]);

    case 'save_settings':
        if (isset($in['rules']) && is_array($in['rules'])) save_setting('rules', sanitize_rules($in['rules']));
        if (isset($in['company']) && is_array($in['company'])) {
            $c = [];
            foreach (['name', 'idno', 'address', 'bank', 'iban', 'mia', 'phone', 'email', 'note'] as $k) $c[$k] = clean($in['company'][$k] ?? '', 300, $k === 'note');
            save_setting('company', $c);
        }
        json_out(['ok' => true, 'rules' => rules(), 'company' => setting('company', new stdClass())]);

    default:
        json_error('action');
}

// ---------------------------------------------------------------- helpers

function current_admin(): ?array
{
    if (empty($_SESSION['admin_id'])) return null;
    $q = db()->prepare('SELECT * FROM admins WHERE id = ?');
    $q->execute([(int)$_SESSION['admin_id']]);
    return $q->fetch() ?: null;
}

function public_admin(array $a): array
{
    return ['id' => (int)$a['id'], 'username' => $a['username'], 'name' => $a['name'], 'lang' => $a['lang']];
}

function pending_count(): int
{
    return (int)db()->query("SELECT COUNT(*) FROM bookings WHERE status = 'pending'")->fetchColumn();
}

function booking_by_id(int $id): array
{
    $q = db()->prepare('SELECT ' . BOOKING_COLS . ' FROM bookings WHERE id = ?');
    $q->execute([$id]);
    $b = $q->fetch();
    if (!$b) json_error('not_found', 404);
    return typed_booking($b);
}

// Create or edit a booking / block from the admin panel.
// The admin may set any time (no package-hour limits), but overlaps are still impossible.
function save_booking(array $in, array $admin): array
{
    $r = rules();
    $id = (int)($in['id'] ?? 0);
    $package = in_array($in['package'] ?? '', ['day', 'evening', 'custom', 'block'], true) ? $in['package'] : 'custom';

    try {
        $start = new DateTimeImmutable((string)($in['starts_at'] ?? ''));
        $end = new DateTimeImmutable((string)($in['ends_at'] ?? ''));
    } catch (Exception $e) {
        json_error('window', 422, ['reason' => 'format']);
    }
    if ($end <= $start) json_error('window', 422, ['reason' => 'duration']);

    $old = $id ? booking_by_id($id) : null;
    if ($package === 'block') {
        $status = 'blocked';
    } elseif ($old && $old['package'] !== 'block') {
        $status = $old['status'];
    } else {
        $status = in_array($in['status'] ?? '', ['pending', 'approved'], true) ? $in['status'] : 'approved';
    }

    $guests = max(0, min(500, (int)($in['guests'] ?? 0)));
    $food = in_array($in['food'] ?? '', ['own', 'catering', 'mixed'], true) ? $in['food'] : 'own';
    $discount = max(0, (int)($in['discount'] ?? 0));
    $price = price_for($r, $package, minutes_between($start, $end), $guests, $discount);
    $manual = !empty($in['price_manual']);
    if ($package === 'block') {
        $price = array_map(fn() => 0, $price);
        $manual = false;
    } elseif ($manual) {
        $price['total'] = max(0, (int)($in['total'] ?? 0));
        $price['advance'] = min($price['total'], (int)$r['prices']['advance']);
    }
    if (isset($in['advance']) && $package !== 'block') $price['advance'] = max(0, (int)$in['advance']);

    $row = [
        'status' => $status, 'package' => $package,
        'starts_at' => fmt_ts($start), 'ends_at' => fmt_ts($end),
        // cleaning time after the event: on by default for bookings, off for blocks
        'busy_until' => fmt_ts(($in['cleaning'] ?? $package !== 'block') ? $end->modify('+' . (int)$r['cleaningMinutes'] . ' minutes') : $end),
        'guests' => $guests, 'standing' => !empty($in['standing']) ? 1 : 0,
        'event_type' => in_array($in['event_type'] ?? '', EVENT_TYPES, true) ? $in['event_type'] : 'other',
        'client_name' => clean($in['client_name'] ?? '', 100),
        'client_phone' => clean($in['client_phone'] ?? '', 40),
        'client_email' => clean($in['client_email'] ?? '', 120),
        'lang' => in_array($in['lang'] ?? '', ['ro', 'ru', 'en'], true) ? $in['lang'] : 'ro',
        'food' => $food,
        'catering_guests' => $food === 'own' ? 0 : max(0, (int)($in['catering_guests'] ?? 0)),
        'preferences' => clean($in['preferences'] ?? '', 2000, true),
        'admin_notes' => clean($in['admin_notes'] ?? '', 4000, true),
        'price_manual' => $manual ? 1 : 0,
    ] + $price;

    // only bookings that hold the slot are checked (a rejected one may be edited freely)
    $active = in_array($status, ACTIVE, true);
    if ($active) {
        lock_bookings();
        assert_free($row['starts_at'], $row['busy_until'], $id);
    }
    if ($id) {
        $sets = implode(', ', array_map(fn($c) => "$c = :$c", array_keys($row)));
        db()->prepare("UPDATE bookings SET $sets WHERE id = :id")->execute($row + ['id' => $id]);
    } else {
        $row['source'] = 'admin';
        if ($status !== 'pending') $row['decided_by'] = $admin['id'];
        $id = insert_booking($row)['id'];
    }
    if ($active) unlock_bookings();
    return booking_by_id($id);
}

function sanitize_rules(array $in): array
{
    $out = [];
    foreach (DEFAULT_RULES as $k => $def) {
        if ($k === 'prices') continue;
        if (!array_key_exists($k, $in)) continue;
        if (is_int($def)) $out[$k] = max(0, (int)$in[$k]);
        elseif (preg_match('/^\d{2}:\d{2}$/', (string)$in[$k])) $out[$k] = (string)$in[$k];
    }
    $out['prices'] = [];
    foreach (DEFAULT_RULES['prices'] as $k => $def) {
        if (isset($in['prices'][$k])) $out['prices'][$k] = max(0, (int)$in['prices'][$k]);
    }
    return $out;
}
