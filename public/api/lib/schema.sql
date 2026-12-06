-- Loft Club bookings — MariaDB / MySQL schema (idempotent: safe to run again).
-- Applied by api/admin.php?action=setup (first run) or by hand in Plesk → Databases → phpMyAdmin → Import.
-- Needs MariaDB 10.5+ (or MySQL 8). Times are local Chișinău time (DATETIME, no time zone).
-- Statements are separated by ";" at the end of a line (the setup action splits on that).

CREATE TABLE IF NOT EXISTS settings (
    `key`      VARCHAR(64) NOT NULL PRIMARY KEY,
    value      LONGTEXT NOT NULL,                      -- JSON
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS admins (
    id            INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    username      VARCHAR(40) NOT NULL UNIQUE,
    name          VARCHAR(80) NOT NULL DEFAULT '',
    password_hash VARCHAR(255) NOT NULL,
    lang          VARCHAR(2) NOT NULL DEFAULT 'ro',
    created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    last_login_at DATETIME NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Simple rate limiting (login attempts, booking requests)
CREATE TABLE IF NOT EXISTS rate_events (
    kind VARCHAR(20) NOT NULL,
    ip   VARCHAR(64) NOT NULL,
    at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    KEY rate_events_lookup (kind, ip, at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Overlaps are prevented in PHP (lib/rules.php → lock_bookings + assert_free): every insert or
-- change that makes a booking active runs inside a lock, so two requests can never take the same time.
CREATE TABLE IF NOT EXISTS bookings (
    id              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    code            VARCHAR(9) NOT NULL UNIQUE,            -- receipt link: /bon/CODE
    status          VARCHAR(10) NOT NULL,
    package         VARCHAR(10) NOT NULL,
    starts_at       DATETIME NOT NULL,
    ends_at         DATETIME NOT NULL,
    busy_until      DATETIME NOT NULL,                     -- ends_at + cleaning time
    guests          INT NOT NULL DEFAULT 0,
    standing        TINYINT(1) NOT NULL DEFAULT 0,         -- ceremony, guests standing (higher capacity)
    event_type      VARCHAR(20) NOT NULL DEFAULT '',
    client_name     VARCHAR(100) NOT NULL DEFAULT '',
    client_phone    VARCHAR(40) NOT NULL DEFAULT '',
    client_email    VARCHAR(120) NOT NULL DEFAULT '',
    lang            VARCHAR(2) NOT NULL DEFAULT 'ro',
    food            VARCHAR(10) NOT NULL DEFAULT 'own',
    catering_guests INT NOT NULL DEFAULT 0,
    preferences     TEXT NOT NULL DEFAULT '',
    -- money, whole lei
    base_price      INT NOT NULL DEFAULT 0,
    extra_minutes   INT NOT NULL DEFAULT 0,
    extra_price     INT NOT NULL DEFAULT 0,
    guests_price    INT NOT NULL DEFAULT 0,
    discount        INT NOT NULL DEFAULT 0,
    price_manual    TINYINT(1) NOT NULL DEFAULT 0,         -- admin typed the total by hand
    total           INT NOT NULL DEFAULT 0,
    advance         INT NOT NULL DEFAULT 0,
    advance_paid    TINYINT(1) NOT NULL DEFAULT 0,
    advance_method  VARCHAR(10) NOT NULL DEFAULT '',       -- bank | mia | card | cash
    advance_paid_at DATETIME NULL,
    admin_notes     TEXT NOT NULL DEFAULT '',
    source          VARCHAR(10) NOT NULL DEFAULT 'site',
    created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    decided_at      DATETIME NULL,
    decided_by      INT UNSIGNED NULL,
    KEY bookings_starts (starts_at),
    KEY bookings_status (status),
    CONSTRAINT bookings_status_chk CHECK (status IN ('pending', 'approved', 'rejected', 'cancelled', 'blocked')),
    CONSTRAINT bookings_package_chk CHECK (package IN ('day', 'evening', 'custom', 'block')),
    CONSTRAINT bookings_food_chk CHECK (food IN ('own', 'catering', 'mixed')),
    CONSTRAINT bookings_source_chk CHECK (source IN ('site', 'admin')),
    CONSTRAINT bookings_times_chk CHECK (ends_at > starts_at AND busy_until >= ends_at),
    CONSTRAINT bookings_decided_by_fk FOREIGN KEY (decided_by) REFERENCES admins (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
