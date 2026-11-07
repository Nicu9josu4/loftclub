<?php
// Loft Club contact form handler for PHP shared hosting (cPanel).
// Receives JSON from ContactSection.vue and sends an e-mail via mail().
// Set TO_EMAIL to the inbox that should receive requests. FROM_EMAIL should be
// an address on your own domain, otherwise many hosts reject or spam-flag mail.

const TO_EMAIL   = 'events@loftclub.md';
const FROM_EMAIL = 'no-reply@loftclub.md';

header('Content-Type: application/json; charset=utf-8');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['ok' => false, 'error' => 'method']);
    exit;
}

$data = json_decode(file_get_contents('php://input'), true);
if (!is_array($data)) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'invalid']);
    exit;
}

// Honeypot: bots fill the hidden "website" field
if (!empty($data['website'])) {
    echo json_encode(['ok' => true]);
    exit;
}

function clean($v, $max = 200) {
    $v = is_scalar($v) ? (string)$v : '';
    $v = str_replace(["\r", "\0"], '', $v);
    return mb_substr(trim($v), 0, $max);
}

$name    = clean($data['name'] ?? '', 100);
$phone   = clean($data['phone'] ?? '', 40);
$event   = clean($data['eventLabel'] ?? ($data['event'] ?? ''), 60);
$date    = clean($data['date'] ?? '', 20);
$guests  = clean($data['guests'] ?? '', 5);
$zone    = clean($data['zone'] ?? '', 20);
$message = clean($data['message'] ?? '', 3000);

if ($name === '' || $phone === '' || !preg_match('/^[0-9+()\s-]{6,}$/', $phone)) {
    http_response_code(422);
    echo json_encode(['ok' => false, 'error' => 'validation']);
    exit;
}

$name = str_replace("\n", ' ', $name);
$subject = '=?UTF-8?B?' . base64_encode("Loft Club: $event — $name") . '?=';
$body = "Nume: $name\nTelefon: $phone\nEveniment: $event\nData: $date\nInvitați: $guests\nZona: $zone\n\n$message\n\n— " . date('Y-m-d H:i') . ' · ' . ($_SERVER['REMOTE_ADDR'] ?? '');
$headers = implode("\r\n", [
    'From: Loft Club <' . FROM_EMAIL . '>',
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
]);

$ok = @mail(TO_EMAIL, $subject, $body, $headers, '-f' . FROM_EMAIL);
if (!$ok) http_response_code(500);
echo json_encode(['ok' => (bool)$ok]);
