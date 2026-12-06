<?php
// E-mail through PHP mail() (Plesk's mailer). Locally (config mail.log set) the
// message is written to a file instead, so nothing is sent while testing.
declare(strict_types=1);

function send_mail(string $to, string $subject, string $body): bool
{
    $m = config()['mail'] ?? [];
    $from = $m['from'] ?? 'no-reply@loftclub.md';
    if (!filter_var($to, FILTER_VALIDATE_EMAIL)) return false;

    if (!empty($m['log'])) {
        $entry = "=== " . date('Y-m-d H:i:s') . "\nTo: $to\nSubject: $subject\n\n$body\n\n";
        return file_put_contents($m['log'], $entry, FILE_APPEND) !== false;
    }

    $headers = implode("\r\n", [
        'From: Loft Club <' . $from . '>',
        'Reply-To: ' . ($m['to'] ?? $from),
        'MIME-Version: 1.0',
        'Content-Type: text/plain; charset=UTF-8',
        'Content-Transfer-Encoding: 8bit',
    ]);
    $subj = '=?UTF-8?B?' . base64_encode($subject) . '?=';
    $ok = @mail($to, $subj, $body, $headers, '-f' . $from);
    if (!$ok) error_log("loftclub mail failed: $to / $subject");
    return $ok;
}

function team_email(): string
{
    return config()['mail']['to'] ?? 'events@loftclub.md';
}

function fmt_when(array $b): string
{
    $s = new DateTimeImmutable($b['starts_at']);
    $e = new DateTimeImmutable($b['ends_at']);
    return $s->format('d.m.Y H:i') . '–' . $e->format('H:i') . ($e->format('Y-m-d') !== $s->format('Y-m-d') ? ' (+1)' : '');
}

// To the team: a new request from the website
function mail_new_request(array $b): void
{
    $body = "Cerere nouă de rezervare (în așteptare)\n\n"
        . 'Când: ' . fmt_when($b) . ' · ' . ($b['package'] === 'evening' ? 'Seară' : 'Zi') . "\n"
        . "Client: {$b['client_name']}\nTelefon: {$b['client_phone']}\nEmail: {$b['client_email']}\n"
        . "Eveniment: {$b['event_type']} · {$b['guests']} invitați" . ($b['standing'] ? ' (în picioare)' : '') . "\n"
        . "Mâncare: {$b['food']}" . ($b['catering_guests'] ? " · catering pentru {$b['catering_guests']}" : '') . "\n"
        . ($b['preferences'] !== '' ? "Preferințe: {$b['preferences']}\n" : '')
        . "Total estimat: {$b['total']} lei\n\n"
        . 'Aprobă sau respinge: ' . site_url('admin/#/b/' . $b['id']) . "\n";
    send_mail(team_email(), "Loft Club: cerere nouă — {$b['client_name']}, " . fmt_when($b), $body);
}

const RECEIPT_MAIL = [
    'ro' => ['subject' => 'Rezervarea ta la Loft Club', 'hello' => 'Bună ziua', 'text' => 'Detaliile rezervării tale le găsești aici (poți descărca și PDF):', 'bye' => 'Cu drag, echipa Loft Club'],
    'ru' => ['subject' => 'Ваше бронирование в Loft Club', 'hello' => 'Здравствуйте', 'text' => 'Детали вашего бронирования (можно скачать PDF):', 'bye' => 'С уважением, команда Loft Club'],
    'en' => ['subject' => 'Your booking at Loft Club', 'hello' => 'Hello', 'text' => 'Your booking details are here (you can also download a PDF):', 'bye' => 'Kind regards, the Loft Club team'],
];

// To the client: link to the receipt
function mail_receipt(array $b): bool
{
    $t = RECEIPT_MAIL[$b['lang']] ?? RECEIPT_MAIL['ro'];
    $body = "{$t['hello']}, {$b['client_name']}!\n\n{$t['text']}\n" . site_url('bon/' . $b['code']) . "\n\n"
        . fmt_when($b) . "\n\n{$t['bye']}\n+373 68 886 345 · loftclub.md\n";
    return send_mail($b['client_email'], $t['subject'] . ' · ' . fmt_when($b), $body);
}
