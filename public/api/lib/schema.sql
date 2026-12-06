-- Loft Club bookings — PostgreSQL schema (idempotent: safe to run again).
-- Applied by api/admin.php?action=setup (first run) or by hand in Plesk → Databases → phpPgAdmin.
-- No extensions needed (works with a normal Plesk database user).
-- Times are local Chișinău time (timestamp without time zone).

CREATE TABLE IF NOT EXISTS settings (
    key        text PRIMARY KEY,
    value      jsonb NOT NULL,
    updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS admins (
    id            serial PRIMARY KEY,
    username      text NOT NULL UNIQUE,
    name          text NOT NULL DEFAULT '',
    password_hash text NOT NULL,
    lang          text NOT NULL DEFAULT 'ro',
    created_at    timestamptz NOT NULL DEFAULT now(),
    last_login_at timestamptz
);

-- Simple rate limiting (login attempts, booking requests)
CREATE TABLE IF NOT EXISTS rate_events (
    kind text NOT NULL,
    ip   text NOT NULL,
    at   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS rate_events_lookup ON rate_events (kind, ip, at);

CREATE TABLE IF NOT EXISTS bookings (
    id              bigserial PRIMARY KEY,
    code            text NOT NULL UNIQUE,                 -- receipt link: /bon/CODE
    status          text NOT NULL CHECK (status IN ('pending', 'approved', 'rejected', 'cancelled', 'blocked')),
    package         text NOT NULL CHECK (package IN ('day', 'evening', 'custom', 'block')),
    starts_at       timestamp NOT NULL,
    ends_at         timestamp NOT NULL,
    busy_until      timestamp NOT NULL,                   -- ends_at + cleaning time
    guests          integer NOT NULL DEFAULT 0,
    standing        boolean NOT NULL DEFAULT false,       -- ceremony, guests standing (higher capacity)
    event_type      text NOT NULL DEFAULT '',
    client_name     text NOT NULL DEFAULT '',
    client_phone    text NOT NULL DEFAULT '',
    client_email    text NOT NULL DEFAULT '',
    lang            text NOT NULL DEFAULT 'ro',
    food            text NOT NULL DEFAULT 'own' CHECK (food IN ('own', 'catering', 'mixed')),
    catering_guests integer NOT NULL DEFAULT 0,
    preferences     text NOT NULL DEFAULT '',
    -- money, whole lei
    base_price      integer NOT NULL DEFAULT 0,
    extra_minutes   integer NOT NULL DEFAULT 0,
    extra_price     integer NOT NULL DEFAULT 0,
    guests_price    integer NOT NULL DEFAULT 0,
    discount        integer NOT NULL DEFAULT 0,
    price_manual    boolean NOT NULL DEFAULT false,       -- admin typed the total by hand
    total           integer NOT NULL DEFAULT 0,
    advance         integer NOT NULL DEFAULT 0,
    advance_paid    boolean NOT NULL DEFAULT false,
    advance_method  text NOT NULL DEFAULT '',             -- bank | mia | card | cash
    advance_paid_at timestamptz,
    admin_notes     text NOT NULL DEFAULT '',
    source          text NOT NULL DEFAULT 'site' CHECK (source IN ('site', 'admin')),
    created_at      timestamptz NOT NULL DEFAULT now(),
    updated_at      timestamptz NOT NULL DEFAULT now(),
    decided_at      timestamptz,
    decided_by      integer REFERENCES admins (id) ON DELETE SET NULL,
    CHECK (ends_at > starts_at),
    CHECK (busy_until >= ends_at)
);

CREATE INDEX IF NOT EXISTS bookings_starts ON bookings (starts_at);
CREATE INDEX IF NOT EXISTS bookings_status ON bookings (status);

-- Two active bookings can never overlap (cleaning time included), even when two
-- people press "Send" in the same second. Pending requests hold their slot too.
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'bookings_no_overlap') THEN
        ALTER TABLE bookings ADD CONSTRAINT bookings_no_overlap
            EXCLUDE USING gist (tsrange(starts_at, busy_until) WITH &&)
            WHERE (status IN ('pending', 'approved', 'blocked'));
    END IF;
END $$;
