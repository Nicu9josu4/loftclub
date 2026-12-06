<?php
// GET api/receipt.php?code=K7M2-X9QA — the client's receipt (read-only, no admin notes).
declare(strict_types=1);
require __DIR__ . '/lib/bootstrap.php';

$code = strtoupper(clean($_GET['code'] ?? '', 12));
if (!preg_match('/^[2-9A-Z]{4}-[2-9A-Z]{4}$/', $code)) json_error('not_found', 404);
if (!rate_limit('receipt', 60, 600)) json_error('rate', 429);

$q = db()->prepare("SELECT code, status, package, guests, standing, event_type, client_name, client_phone, client_email, lang,
                           food, catering_guests, preferences, base_price, extra_minutes, extra_price, guests_price,
                           discount, price_manual, total, advance, advance_paid, advance_method,
                           DATE_FORMAT(starts_at, '" . SQL_TS . "') AS starts_at,
                           DATE_FORMAT(ends_at, '" . SQL_TS . "') AS ends_at,
                           DATE_FORMAT(created_at, '" . SQL_TS . "') AS created_at
                    FROM bookings WHERE code = ? AND package <> 'block'");
$q->execute([$code]);
$b = $q->fetch();
if (!$b) {
    rate_hit('receipt');
    json_error('not_found', 404);
}
json_out(['ok' => true, 'booking' => typed_booking($b),'company' => setting('company', new stdClass())]);
