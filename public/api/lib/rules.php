<?php
// Booking rules and price calculation. Values are editable from the admin panel
// (Settings → stored in the `settings` table); these are the defaults (winter 2026–2027).
// The same logic runs in the browser (src/booking/rules.js) to show prices instantly;
// the server is the one that decides.
declare(strict_types=1);

const DEFAULT_RULES = [
    'dayOpen'         => '08:00', // earliest start of any event
    'dayLatestEnd'    => '17:00', // the 5h30 of the day package must end by this time
    'eveningStart'    => '18:00',
    'eveningEnd'      => '23:30',
    'latestEnd'       => '04:00', // next morning, with extra hours
    'baseMinutes'     => 330,     // 5h30 in every package
    'cleaningMinutes' => 120,
    'stepMinutes'     => 30,
    'maxDaysAhead'    => 92,
    'editLockDays'    => 14,      // changes only up to 2 weeks before the event
    'maxGuestsSeated'   => 40,
    'maxGuestsStanding' => 80,
    'prices' => [
        'day'            => 4000,
        'evening'        => 4500,
        'extraHour'      => 600,
        'includedGuests' => 25,
        'extraGuest'     => 100,
        'advance'        => 500,
    ],
];

const EVENT_TYPES = ['birthday', 'christening', 'anniversary', 'wedding', 'ceremony', 'corporate', 'private', 'other'];

function rules(): array
{
    $saved = setting('rules', []);
    $r = array_replace(DEFAULT_RULES, is_array($saved) ? $saved : []);
    $r['prices'] = array_replace(DEFAULT_RULES['prices'], is_array($saved['prices'] ?? null) ? $saved['prices'] : []);
    return $r;
}

// "HH:MM" on a given date (Y-m-d) → DateTimeImmutable; $nextDay for times after midnight
function at(string $date, string $hm, bool $nextDay = false): DateTimeImmutable
{
    $d = new DateTimeImmutable($date . ' ' . $hm . ':00');
    return $nextDay ? $d->modify('+1 day') : $d;
}

function minutes_between(DateTimeImmutable $a, DateTimeImmutable $b): int
{
    return intdiv($b->getTimestamp() - $a->getTimestamp(), 60);
}

function price_for(array $r, string $package, int $durationMinutes, int $guests, int $discount = 0): array
{
    $p = $r['prices'];
    $base = $package === 'evening' ? (int)$p['evening'] : ($package === 'day' ? (int)$p['day'] : 0);
    $extraMin = max(0, $durationMinutes - (int)$r['baseMinutes']);
    $extraPrice = (int)round($extraMin / 60 * (int)$p['extraHour']);
    $guestsPrice = max(0, $guests - (int)$p['includedGuests']) * (int)$p['extraGuest'];
    $total = max(0, $base + $extraPrice + $guestsPrice - max(0, $discount));
    return [
        'base_price'    => $base,
        'extra_minutes' => $extraMin,
        'extra_price'   => $extraPrice,
        'guests_price'  => $guestsPrice,
        'discount'      => max(0, $discount),
        'total'         => $total,
        'advance'       => min($total, (int)$p['advance']),
    ];
}

/**
 * Check the time window of a request coming from the website.
 * $date = day of the event (Y-m-d); $start/$end = "HH:MM" (end may be after midnight).
 * Returns [starts, ends] or an error code string.
 */
function validate_window(array $r, string $package, string $date, string $start, string $end)
{
    if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $date) || !preg_match('/^\d{2}:\d{2}$/', $start) || !preg_match('/^\d{2}:\d{2}$/', $end)) {
        return 'format';
    }
    try {
        $s = at($date, $start);
        $e = at($date, $end);
    } catch (Exception $ex) {
        return 'format';
    }
    if ($e <= $s) $e = $e->modify('+1 day'); // ends after midnight

    $step = (int)$r['stepMinutes'];
    if (((int)$s->format('i')) % $step || ((int)$e->format('i')) % $step) return 'step';

    $open = at($date, $r['dayOpen']);
    $latest = at($date, $r['latestEnd'], true);
    if ($s < $open || $e > $latest) return 'hours';

    $dur = minutes_between($s, $e);
    if ($dur < (int)$r['baseMinutes']) return 'duration';

    if ($package === 'day') {
        // the included 5h30 must fit before dayLatestEnd; extra hours may go later
        if ($s->modify('+' . (int)$r['baseMinutes'] . ' minutes') > at($date, $r['dayLatestEnd'])) return 'hours';
    } elseif ($package === 'evening') {
        // must cover the whole evening; extra hours may start earlier or end later
        if ($s > at($date, $r['eveningStart'])) return 'hours';
        $eveEnd = at($date, $r['eveningEnd'], $r['eveningEnd'] < $r['eveningStart']);
        if ($e < $eveEnd) return 'hours';
    } else {
        return 'package';
    }

    $now = new DateTimeImmutable('now');
    if ($s <= $now) return 'past';
    if ($s > $now->setTime(0, 0)->modify('+' . (int)$r['maxDaysAhead'] . ' days')) return 'too_far';

    return [$s, $e];
}

function busy_until(array $r, DateTimeImmutable $end, string $status): DateTimeImmutable
{
    return $status === 'blocked' ? $end : $end->modify('+' . (int)$r['cleaningMinutes'] . ' minutes');
}

function fmt_ts(DateTimeImmutable $d): string
{
    return $d->format('Y-m-d H:i:s');
}

// Active bookings overlapping [from, to) — times only, no client data (public)
function busy_ranges(string $from, string $to): array
{
    $q = db()->prepare("SELECT DATE_FORMAT(starts_at, '" . SQL_TS . "') AS start,
                               DATE_FORMAT(ends_at, '" . SQL_TS . "') AS `end`,
                               DATE_FORMAT(busy_until, '" . SQL_TS . "') AS busyUntil
                        FROM bookings
                        WHERE status IN ('pending', 'approved', 'blocked')
                          AND starts_at < ? AND busy_until > ?
                        ORDER BY starts_at");
    $q->execute([$to, $from]);
    return $q->fetchAll();
}

// "2027-01-16T18:00" — the time format the browser works with
const SQL_TS = '%Y-%m-%dT%H:%i';

// ---------------------------------------------------------------- no overlaps
// MariaDB has no "exclusion constraint", so every change that makes a booking active runs
// like this:  lock_bookings() → assert_free() → INSERT/UPDATE → unlock_bookings().
// The lock is shared by all requests, so two of them can never check-then-save at the same time.

function lock_bookings(): void
{
    $got = db()->query("SELECT GET_LOCK('loftclub_bookings', 10)")->fetchColumn();
    if ((int)$got !== 1) json_error('busy', 503);
}

function unlock_bookings(): void
{
    db()->query("SELECT RELEASE_LOCK('loftclub_bookings')")->fetchColumn();
}

// INSERT with a fresh receipt code (retried if the code already exists). Returns the row with id and code.
function insert_booking(array $row): array
{
    for ($try = 0; $try < 3; $try++) {
        $row['code'] = new_code();
        $cols = array_keys($row);
        try {
            db()->prepare('INSERT INTO bookings (' . implode(',', $cols) . ') VALUES (' . implode(',', array_map(fn($c) => ':' . $c, $cols)) . ')')
                ->execute($row);
            $row['id'] = (int)db()->lastInsertId();
            return $row;
        } catch (PDOException $e) {
            if (($e->errorInfo[1] ?? 0) === 1062 && $try < 2) continue; // duplicate code → new code
            unlock_bookings();
            error_log('loftclub booking insert: ' . $e->getMessage());
            json_error('db', 500);
        }
    }
    return $row;
}

// Stops with 409 "taken" when [start, busyUntil) touches another active booking
// (each booking's range already includes its own cleaning time).
function assert_free(string $start, string $busyUntil, int $exceptId = 0): void
{
    $q = db()->prepare("SELECT 1 FROM bookings
                        WHERE status IN ('pending', 'approved', 'blocked')
                          AND starts_at < ? AND busy_until > ? AND id <> ?
                        LIMIT 1");
    $q->execute([$busyUntil, $start, $exceptId]);
    if ($q->fetchColumn()) {
        unlock_bookings();
        json_error('taken', 409);
    }
}
