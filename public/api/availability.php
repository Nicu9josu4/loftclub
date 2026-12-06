<?php
// GET api/availability.php?from=2027-01-01&to=2027-02-01
// Public: busy time ranges (no client data) + the current rules and prices.
declare(strict_types=1);
require __DIR__ . '/lib/bootstrap.php';

$from = (string)($_GET['from'] ?? '');
$to   = (string)($_GET['to'] ?? '');
if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $from) || !preg_match('/^\d{4}-\d{2}-\d{2}$/', $to) || $to <= $from) {
    json_error('range');
}
// a little margin on both sides so events around midnight / cleaning are included
$f = (new DateTimeImmutable($from))->modify('-1 day')->format('Y-m-d');
$t = (new DateTimeImmutable($to))->modify('+2 days')->format('Y-m-d');
if ((new DateTimeImmutable($f))->diff(new DateTimeImmutable($t))->days > 120) json_error('range');

$r = rules();
json_out([
    'ok'    => true,
    'now'   => (new DateTimeImmutable('now'))->format('Y-m-d\TH:i'),
    'rules' => $r,
    'busy'  => busy_ranges($f, $t),
]);
