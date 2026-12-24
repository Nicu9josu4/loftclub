# Rezervări Loft Club — specificație

Calendar propriu pe site (înlocuiește Cal.com), panou de administrare și bon pentru client.
Datele stau în MariaDB pe host.md (Plesk, cu phpMyAdmin), logica în PHP (`public/api/`).

## Faze

| Faza | Ce conține | Stare |
|---|---|---|
| 1 | Baza de date, API PHP, calendarul nou (RO/RU/EN), admin cu parolă, email la cerere nouă, bon cu link + PDF | în lucru |
| 2 | Bot Telegram (grup de notificări cu Aprobă/Respinge, bonul trimis clientului), passkey (Face ID / amprentă), Google Calendar în ambele sensuri, PWA pe telefon | — |
| 3 | Meniu catering: pagină de bucate în admin (nume în 3 limbi, preț/persoană, poză webp), clientul alege bucatele | — |
| 4 | Grup Telegram pe eveniment + cod QR, arhivă de poze | — |

## Programul (iarna 2026–2027, prețurile se schimbă din admin)

| | Program de zi | Program de seară |
|---|---|---|
| Interval de bază | orice 5h30 între **08:00** și **17:00** | **18:00–23:30** |
| Preț de bază | 4 000 lei | 4 500 lei |
| Ore extra | +600 lei/oră (pas de 30 min), prelungire spre seară doar dacă seara e liberă | +600 lei/oră: mai devreme (doar dacă dimineața e liberă) sau după 23:30, până la **04:00** |
| Invitați | +100 lei/persoană peste 25 | la fel |

- Ora cadou de pregătire **nu apare** pe site, se decide la fața locului.
- **Curățenie: 2h** după fiecare eveniment. Un interval e liber doar dacă între două evenimente rămân cel puțin 2h.
  Exemple: zi + seară în aceeași zi → ziua se termină cel târziu la 16:00. Seara până la 04:00 → a doua zi se poate de la 08:00.
- Capacitate: **40** așezați, **80** în picioare (ceremonii).
- Rezervare: din **aceeași zi** până la **3 luni** înainte.
- Reduceri / promoții: câmp de reducere pe fiecare rezervare (coduri promoționale mai târziu).

## Fluxul unei rezervări

1. Clientul alege ziua → pachetul → ora → completează datele: nume, telefon, email, tipul evenimentului,
   nr. invitați, mâncare (proprie / catering / mixt + câte persoane cu catering), preferințe.
2. Se creează o **cerere** (`pending`). Intervalul e blocat **până la aprobare sau respingere**. Pe site apare doar „ocupat”.
3. Echipa primește email (Faza 2: și mesaj în grupul Telegram).
4. Adminul apasă **Aprobă** → rezervarea e confirmată. Datele de plată ale avansului le trimite echipa.
5. **Avans 500 lei** (transfer, MIA, card, numerar) — marcat manual în admin; se scade din total.
6. Clientul primește un **link cu cod** (bon): doar vizualizare, descărcabil ca PDF, în limba clientului.
   Linkul se copiază sau se trimite pe email din admin.
7. Modificări: doar din admin; adminul e avertizat dacă mai sunt sub **2 săptămâni** până la eveniment.
8. Partenerul de catering e anunțat de echipă (nu automat).

Adminul poate adăuga și manual: rezervări primite la telefon / cash sau **blocări** fără client.

## Roluri

- **Admin** — tot panoul (login cu parolă; Faza 2: passkey).
- **Client** — fără cont: vede bonul prin link `https://loftclub.md/bon/COD`.

## Tehnic

- `public/api/` — PHP 8.1+, PDO MySQL (MariaDB 10.5+ / MySQL 8). `api/lib/` nu e accesibil din browser.
- Configurarea cu parole stă **în afara folderului public**: `private/config.php` (local: în rădăcina proiectului,
  ignorat de git; pe server: lângă `httpdocs`). Se generează din `.env` la deploy.
- Suprapunerile sunt imposibile chiar și la 2 cereri simultane: orice salvare care ocupă un interval se face sub
  o blocare comună (`GET_LOCK`), cu verificarea intervalului `[început, sfârșit + curățenie)` înainte de scriere.
- Pagini: `/admin/` (panou) și `/bon/COD` (bon) — `noindex`, excluse din sitemap.
- Local: MariaDB 10.6 în Docker + PHP în Docker (`docker/php`).

## Pornire locală

1. Docker Desktop pornit. Baza: containerul `loftclub_mariadb` (MariaDB 10.6, port **3307**), utilizator `loftclub`,
   baza `loftclub_app`; parolele locale sunt în `private/mariadb-dev.txt`.
2. `private/config.php` există deja local (parola bazei; emailurile merg în `private/mail.log`).
3. `npm run api` — PHP 8.2 în Docker pe portul 8081 (`docker/php/`).
4. `npm run dev` — site-ul pe http://localhost:5174, `/api` merge automat la PHP.
5. Admin: http://localhost:5174/admin/ — datele de intrare locale sunt în `private/dev-admin.txt`.

## Punere în funcțiune pe host.md (Plesk)

1. **Plesk → Databases → Add Database**: **MariaDB**, nume `loftclub_`, *Related site* = loftclub.md,
   utilizator nou cu parolă generată (fără „access to all databases”).
2. **Plesk → PHP Settings**: extensia `pdo_mysql` trebuie să fie activă (de obicei este).
3. Datele bazei ajung la PHP fie prin variabile de mediu (vezi mai jos), fie prin `npm run deploy` cu
   `FTP_REMOTE_DIR=/httpdocs`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` în `.env` (generează `/private/config.php`
   lângă `httpdocs`, neaccesibil din browser).
4. **Tabelele + primul admin**: local, `npm run admin-sql` → întreabă utilizatorul, numele și parola (minim 10 caractere)
   și scrie `private/admin.sql` (tabelele + contul, parola doar criptată). Apoi Plesk → Databases → `loftclub_` →
   **phpMyAdmin** → **Import** → alege `private/admin.sql` → **Import**.
   Încă un admin sau parolă uitată: rulezi din nou `npm run admin-sql` și imporți fișierul (tabelele existente nu se
   ating; pentru un utilizator existent se schimbă numele și parola).
5. Intră pe https://loftclub.md/admin/ → **Setări**: completează datele firmei pentru bon; verifică prețurile.
6. Fă o rezervare de test pe site și verifică emailul la events@loftclub.md.
7. **Node.js** din Plesk rămâne activat (pagina lui *Deployment* face instalarea și build-ul la fiecare push), iar **.NET Core** rămâne
   dezactivat. Adresele care nu sunt fișiere (`/bon/COD`, `/ru`, 404) le servește `app.js` din rădăcina proiectului.

**phpMyAdmin**: Plesk → Databases → `loftclub_` → **phpMyAdmin**. Tabelele: `bookings` (rezervările),
`admins`, `settings` (prețuri, program, datele firmei, ca JSON), `rate_events` (protecție anti-spam).
Copie de rezervă: phpMyAdmin → **Export** → SQL. Ștergerea unui admin: rândul lui din tabelul `admins`.

### Varianta: datele bazei din variabile de mediu (fără `private/config.php`)

PHP poate citi aceleași valori ca în `.env` direct din variabilele de mediu. Dacă o variabilă e setată, are prioritate
față de `config.php`; dacă nu există nici variabile, nici `config.php`, API-ul răspunde `{"error":"config"}`.

În Plesk: **Websites & Domains → loftclub.md → Apache & nginx Settings → Additional Apache directives**,
în **ambele** câmpuri (HTTP și HTTPS):

```apache
SetEnv DB_HOST localhost
SetEnv DB_PORT 3306
SetEnv DB_NAME numele_bazei
SetEnv DB_USER utilizatorul_bazei
SetEnv DB_PASSWORD parola_bazei
SetEnv SITE_URL https://loftclub.md
SetEnv MAIL_TO events@loftclub.md
SetEnv MAIL_FROM no-reply@loftclub.md
```

- Variabilele din secțiunea **Node.js** a Plesk **nu** ajung la PHP — acolo nu au efect pentru rezervări.
- Merge doar dacă PHP e rulat prin Apache (setarea implicită în Plesk). Dacă în *PHP Settings* e ales
  „FPM application served by nginx”, directivele Apache nu ajung la PHP — atunci folosiți `private/config.php`.
- Parola nu poate conține spații în forma de mai sus; dacă are, puneți valoarea între ghilimele: `SetEnv DB_PASSWORD "a b"`.
- Test: `https://loftclub.md/api/availability.php?from=2027-01-01&to=2027-02-01` → `{"ok":true,...}` (după importul tabelelor).
