<?php
// POST api/booking.php — a booking request from the website calendar.
// Creates a `pending` booking that holds the time slot until the team approves or rejects it.
declare(strict_types=1);
require __DIR__ . '/lib/bootstrap.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') json_error('method', 405);
$in = json_input();

// Honeypot: bots fill the hidden "website" field
if (!empty($in['website'])) json_out(['ok' => true, 'code' => 'XXXX-XXXX']);

if (!rate_limit('booking', 5, 3600)) json_error('rate', 429);

$r = rules();
$package = in_array($in['package'] ?? '', ['day', 'evening'], true) ? $in['package'] : '';
$win = validate_window($r, $package, (string)($in['date'] ?? ''), (string)($in['start'] ?? ''), (string)($in['end'] ?? ''));
if (!is_array($win)) json_error('window', 422, ['reason' => $win]);
[$start, $end] = $win;

$name  = clean($in['name'] ?? '', 100);
$phone = clean($in['phone'] ?? '', 40);
$email = clean($in['email'] ?? '', 120);
$standing = !empty($in['standing']);
$guests = (int)($in['guests'] ?? 0);
$maxGuests = $standing ? (int)$r['maxGuestsStanding'] : (int)$r['maxGuestsSeated'];
$food = in_array($in['food'] ?? '', ['own', 'catering', 'mixed'], true) ? $in['food'] : 'own';
$cateringGuests = $food === 'own' ? 0 : max(0, min($guests, (int)($in['cateringGuests'] ?? 0)));
if ($food === 'catering') $cateringGuests = $guests;
$event = in_array($in['eventType'] ?? '', EVENT_TYPES, true) ? $in['eventType'] : 'other';
$lang = in_array($in['lang'] ?? '', ['ro', 'ru', 'en'], true) ? $in['lang'] : 'ro';

$errors = [];
if ($name === '') $errors[] = 'name';
if (!preg_match('/^[0-9+()\s-]{6,}$/', $phone)) $errors[] = 'phone';
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) $errors[] = 'email';
if ($guests < 1 || $guests > $maxGuests) $errors[] = 'guests';
if ($errors) json_error('validation', 422, ['fields' => $errors]);

$price = price_for($r, $package, minutes_between($start, $end), $guests);

$row = [
    'status' => 'pending', 'package' => $package,
    'starts_at' => fmt_ts($start), 'ends_at' => fmt_ts($end), 'busy_until' => fmt_ts(busy_until($r, $end, 'pending')),
    'guests' => $guests, 'standing' => $standing ? 'true' : 'false', 'event_type' => $event,
    'client_name' => $name, 'client_phone' => $phone, 'client_email' => $email, 'lang' => $lang,
    'food' => $food, 'catering_guests' => $cateringGuests,
    'preferences' => clean($in['preferences'] ?? '', 2000, true),
    'source' => 'site',
] + $price;

rate_hit('booking');
for ($try = 0; $try < 3; $try++) {
    $row['code'] = new_code();
    $cols = array_keys($row);
    $sql = 'INSERT INTO bookings (' . implode(',', $cols) . ') VALUES (' . implode(',', array_map(fn($c) => ':' . $c, $cols)) . ') RETURNING id';
    try {
        $q = db()->prepare($sql);
        $q->execute($row);
        $row['id'] = (int)$q->fetchColumn();
        break;
    } catch (PDOException $e) {
        if ($e->getCode() === '23P01') json_error('taken', 409);       // overlaps another booking
        if ($e->getCode() !== '23505' || $try === 2) {                  // 23505 = code collision → retry
            error_log('loftclub booking: ' . $e->getMessage());
            json_error('db', 500);
        }
    }
}

$row['standing'] = $standing;
mail_new_request($row);

json_out(['ok' => true, 'code' => $row['code'], 'total' => $row['total'], 'advance' => $row['advance']]);
